(function () {
  const brand = document.querySelector(".topbar .brand");
  if (!brand) return;

  const wrap = document.createElement("div");
  wrap.className = "nav-wrap";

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
  home.innerHTML = 'Home <i>&rarr;</i>';
  menu.appendChild(home);

  wrap.appendChild(btn);
  wrap.appendChild(menu);
  brand.insertBefore(wrap, brand.firstChild);

  let loaded = false;

  async function loadLinks() {
    if (loaded) return;
    loaded = true;
    try {
      const res = await fetch("/index.html", { cache: "no-cache" });
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      const cards = doc.querySelectorAll("nav a.card");
      const currentPath = window.location.pathname.replace(/\/$/, "");

      cards.forEach((card) => {
        const href = card.getAttribute("href");
        const label = card.childNodes[0].textContent.trim();
        const a = document.createElement("a");
        a.href = href;
        a.innerHTML = `${label} <i>&rarr;</i>`;

        if (href && href.replace(/\/$/, "") === currentPath) {
          a.classList.add("current");
        }
        menu.appendChild(a);
      });
    } catch (err) {
      console.error("Failed to load menu from index.html", err);
    }
  }

  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = menu.classList.toggle("hidden");
    btn.setAttribute("aria-expanded", String(!isHidden));
    if (!isHidden) loadLinks();
  });

  document.addEventListener("click", (e) => {
    if (!wrap.contains(e.target)) {
      menu.classList.add("hidden");
      btn.setAttribute("aria-expanded", "false");
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      menu.classList.add("hidden");
      btn.setAttribute("aria-expanded", "false");
    }
  });
})();
