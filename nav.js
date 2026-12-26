(function () {
  const toolbar = document.querySelector(".topbar .toolbar");
  if (!toolbar) return;

  const wrap = document.createElement("div");
  wrap.className = "nav-wrap";

  const searchBtn = document.createElement("button");
  searchBtn.type = "button";
  searchBtn.className = "search-btn";
  searchBtn.setAttribute("aria-label", "Search site");
  searchBtn.setAttribute("aria-haspopup", "dialog");
  searchBtn.setAttribute("aria-expanded", "false");
  searchBtn.title = "Search (/ or Ctrl+K)";
  searchBtn.innerHTML =
    '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="11" cy="11" r="7"></circle>' +
    '<line x1="20" y1="20" x2="16.2" y2="16.2"></line>' +
    "</svg>";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "menu-btn";
  btn.setAttribute("aria-label", "Navigation menu");
  btn.setAttribute("aria-expanded", "false");
  btn.innerHTML = "&#9776;";

  const menu = document.createElement("nav");
  menu.className = "nav-dropdown hidden";

  // Always include Home at the top
  const home = document.createElement("a");
  home.href = "/";
  home.innerHTML = "Home <i>&rarr;</i>";
  menu.appendChild(home);

  wrap.appendChild(searchBtn);
  wrap.appendChild(btn);
  wrap.appendChild(menu);
  toolbar.appendChild(wrap);

  // Search Modal Overlay
  const backdrop = document.createElement("div");
  backdrop.className = "search-backdrop hidden";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-label", "Search Thssysnet");

  const modal = document.createElement("div");
  modal.className = "search-modal";

  const inputWrap = document.createElement("div");
  inputWrap.className = "search-input-wrap";

  const inputIcon = document.createElement("span");
  inputIcon.className = "search-input-icon";
  inputIcon.setAttribute("aria-hidden", "true");
  inputIcon.innerHTML =
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
    '<circle cx="11" cy="11" r="7"></circle>' +
    '<line x1="20" y1="20" x2="16.2" y2="16.2"></line>' +
    "</svg>";

  const searchInput = document.createElement("input");
  searchInput.type = "search";
  searchInput.className = "search-input";
  searchInput.placeholder = "Search pages, tools, and study guides...";
  searchInput.autocomplete = "off";
  searchInput.spellcheck = false;
  searchInput.setAttribute("aria-label", "Search pages, tools, and study guides");

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "search-close";
  closeBtn.setAttribute("aria-label", "Close search");
  closeBtn.innerHTML = "&times;";

  inputWrap.appendChild(inputIcon);
  inputWrap.appendChild(searchInput);
  inputWrap.appendChild(closeBtn);

  const resultsEl = document.createElement("div");
  resultsEl.className = "search-results";
  resultsEl.setAttribute("role", "listbox");

  const footer = document.createElement("div");
  footer.className = "search-footer";
  footer.innerHTML =
    '<span><kbd>&uarr;</kbd><kbd>&darr;</kbd> Navigate</span>' +
    '<span><kbd>Enter</kbd> Open</span>' +
    '<span><kbd>Esc</kbd> Close</span>';

  modal.appendChild(inputWrap);
  modal.appendChild(resultsEl);
  modal.appendChild(footer);
  backdrop.appendChild(modal);
  document.body.appendChild(backdrop);

  let loaded = false;
  let searchItems = [];
  let searchLoaded = false;
  let searchLoading = null;
  let filteredItems = [];
  let activeIndex = 0;

  function normalizePath(p) {
    if (!p) return "/";
    const cleaned = p.replace(/\/+$/, "");
    return cleaned || "/";
  }

  const currentPath = normalizePath(window.location.pathname);

  function closeMenu() {
    menu.classList.add("hidden");
    btn.setAttribute("aria-expanded", "false");
  }

  async function loadLinks() {
    if (loaded) return;
    loaded = true;
    try {
      const res = await fetch("/index.html", { cache: "no-cache" });
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const cards = doc.querySelectorAll("nav a.card");

      cards.forEach((card) => {
        const href = card.getAttribute("href");
        const label = card.childNodes[0].textContent.trim();
        const a = document.createElement("a");
        a.href = href;
        a.innerHTML = `${label} <i>&rarr;</i>`;

        if (href && normalizePath(href) === currentPath) {
          a.classList.add("current");
        }
        menu.appendChild(a);
      });
    } catch (err) {
      console.error("Failed to load menu from index.html", err);
    }
  }

  async function loadSearchIndex() {
    if (searchLoaded) return searchItems;
    if (searchLoading) return searchLoading;

    searchLoading = fetch("/search-index.json", { cache: "no-cache" })
      .then((res) => {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          searchItems = data;
          searchLoaded = true;
        }
        return searchItems;
      })
      .catch(() => {
        searchLoading = null;
        return [];
      });

    return searchLoading;
  }

  function scoreItem(item, tokens) {
    if (!tokens.length) return 1;
    const title = (item.title || "").toLowerCase();
    const path = (item.path || "").toLowerCase();
    const desc = (item.description || "").toLowerCase();
    const category = (item.category || "").toLowerCase();
    const keywords = Array.isArray(item.keywords)
      ? item.keywords.join(" ").toLowerCase()
      : String(item.keywords || "").toLowerCase();

    const haystack = `${title} ${path} ${category} ${desc} ${keywords}`;
    let score = 0;

    for (const tok of tokens) {
      if (!haystack.includes(tok)) return 0;
      if (title === tok) score += 12;
      else if (title.startsWith(tok)) score += 8;
      else if (title.includes(tok)) score += 6;
      if (path.includes(tok)) score += 4;
      if (keywords.includes(tok)) score += 3;
      if (category.includes(tok)) score += 2;
      if (desc.includes(tok)) score += 2;
    }

    return score;
  }

  function renderResults(query) {
    const trimmed = query.trim().toLowerCase();
    const tokens = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];

    if (!searchLoaded) {
      resultsEl.innerHTML = "";
      const empty = document.createElement("div");
      empty.className = "search-empty";
      empty.textContent = "Loading search index...";
      resultsEl.appendChild(empty);
      filteredItems = [];
      return;
    }

    const scored = searchItems
      .map((item) => ({ item, score: scoreItem(item, tokens) }))
      .filter((entry) => entry.score > 0);

    if (tokens.length) {
      scored.sort((a, b) => b.score - a.score || (a.item.title || "").localeCompare(b.item.title || ""));
    }

    filteredItems = scored.map((entry) => entry.item);
    activeIndex = 0;
    resultsEl.innerHTML = "";

    if (!filteredItems.length) {
      const empty = document.createElement("div");
      empty.className = "search-empty";
      empty.textContent = `No matches for "${query.trim()}".`;
      resultsEl.appendChild(empty);
      return;
    }

    filteredItems.forEach((item, idx) => {
      const a = document.createElement("a");
      a.className = "search-item";
      a.href = item.path || "/";
      a.setAttribute("role", "option");
      a.setAttribute("aria-selected", idx === activeIndex ? "true" : "false");

      if (idx === activeIndex) a.classList.add("active");
      if (normalizePath(item.path) === currentPath) a.classList.add("current");

      const top = document.createElement("div");
      top.className = "search-item-top";

      const title = document.createElement("span");
      title.className = "search-item-title";
      title.textContent = item.title || item.path;

      const meta = document.createElement("span");
      meta.className = "search-item-path";
      meta.textContent = item.path || "/";

      top.appendChild(title);
      top.appendChild(meta);
      a.appendChild(top);

      if (item.description) {
        const desc = document.createElement("div");
        desc.className = "search-item-desc";
        desc.textContent = item.description;
        a.appendChild(desc);
      }

      a.addEventListener("mouseenter", () => {
        setActiveIndex(idx);
      });

      a.addEventListener("click", () => {
        closeSearch(false);
      });

      resultsEl.appendChild(a);
    });
  }

  function setActiveIndex(idx) {
    const items = resultsEl.querySelectorAll(".search-item");
    if (!items.length) return;
    activeIndex = (idx + items.length) % items.length;
    items.forEach((el, i) => {
      const isActive = i === activeIndex;
      el.classList.toggle("active", isActive);
      el.setAttribute("aria-selected", String(isActive));
      if (isActive) {
        el.scrollIntoView({ block: "nearest" });
      }
    });
  }

  function isSearchOpen() {
    return !backdrop.classList.contains("hidden");
  }

  async function openSearch() {
    closeMenu();
    backdrop.classList.remove("hidden");
    searchBtn.setAttribute("aria-expanded", "true");
    renderResults(searchInput.value);
    requestAnimationFrame(() => {
      searchInput.focus();
      searchInput.select();
    });
    if (!searchLoaded) {
      await loadSearchIndex();
      if (isSearchOpen()) {
        if (!searchLoaded) {
          resultsEl.innerHTML = "";
          const empty = document.createElement("div");
          empty.className = "search-empty";
          empty.textContent = "Unable to load search index.";
          resultsEl.appendChild(empty);
          return;
        }
        renderResults(searchInput.value);
      }
    }
  }

  function closeSearch(restoreFocus = true) {
    if (!isSearchOpen()) return;
    backdrop.classList.add("hidden");
    searchBtn.setAttribute("aria-expanded", "false");
    if (restoreFocus) searchBtn.focus();
  }

  searchBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (isSearchOpen()) closeSearch();
    else openSearch();
  });

  closeBtn.addEventListener("click", () => closeSearch());

  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeSearch();
  });

  searchInput.addEventListener("input", () => {
    renderResults(searchInput.value);
  });

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex(activeIndex + 1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(activeIndex - 1);
    } else if (e.key === "Enter") {
      const target = filteredItems[activeIndex];
      if (target && target.path) {
        e.preventDefault();
        window.location.href = target.path;
      }
    }
  });

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    closeSearch(false);
    const isHidden = menu.classList.toggle("hidden");
    btn.setAttribute("aria-expanded", String(!isHidden));
    if (!isHidden) loadLinks();
  });

  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) {
      closeMenu();
    }
  });

  document.addEventListener("keydown", (e) => {
    const key = e.key.toLowerCase();
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    const isTypingTarget =
      tag === "input" ||
      tag === "textarea" ||
      tag === "select" ||
      (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && key === "k") {
      e.preventDefault();
      if (isSearchOpen()) closeSearch();
      else openSearch();
      return;
    }

    if (e.key === "/" && !isTypingTarget && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      openSearch();
      return;
    }

    if (e.key === "Escape") {
      if (isSearchOpen()) {
        closeSearch();
      } else {
        closeMenu();
      }
    }
  });
})();
