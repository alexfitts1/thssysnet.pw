import html
import os
import re
from datetime import datetime, timezone
from xml.sax.saxutils import escape

BASE_URL = "https://thssysnet.pw"
EXCLUDE_DIRS = {".git", ".github"}
EXCLUDE_FILES = {"404.html"}


def extract_title(filepath, fallback_name):
    """Read <title> from an HTML file and strip 'Thssysnet'."""
    try:
        with open(filepath, "r", encoding="utf-8", errors="ignore") as f:
            content = f.read()
        match = re.search(r"<title[^>]*>(.*?)</title>", content, re.IGNORECASE | re.DOTALL)
        if match:
            raw = html.unescape(match.group(1)).strip()
            # Collapse internal whitespace
            raw = re.sub(r"\s+", " ", raw)
            # Strip leading/trailing "Thssysnet" and common separators
            cleaned = re.sub(r"^thssysnet[\s\-–—|:]*", "", raw, flags=re.IGNORECASE).strip()
            cleaned = re.sub(r"[\s\-–—|:]*thssysnet$", "", cleaned, flags=re.IGNORECASE).strip()
            if cleaned:
                return cleaned
            if raw.lower() == "thssysnet":
                return "Home"
    except Exception:
        pass

    if fallback_name in ("index.html", ""):
        return "Home"
    stem = os.path.splitext(fallback_name)[0]
    return stem.replace("-", " ").replace("_", " ").title()


def build_entry(root, filename):
    full_path = os.path.join(root, filename)
    rel_path = os.path.relpath(full_path, ".").replace(os.sep, "/")

    # Clean URLs: index.html -> /, folder/index.html -> /folder, page.html -> /page
    if rel_path == "index.html":
        path_part = "/"
        loc = f"{BASE_URL}/"
        depth = 0
        sort_key = (0, [])
    elif rel_path.endswith("/index.html"):
        folder = rel_path[:-11]  # strip "/index.html"
        path_part = f"/{folder}"
        loc = f"{BASE_URL}/{folder}"
        parts = [p.lower() for p in folder.split("/")]
        depth = len(parts)
        sort_key = (1, parts, 0)
    else:
        slug = rel_path[:-5]  # strip ".html"
        path_part = f"/{slug}"
        loc = f"{BASE_URL}/{slug}"
        parts = [p.lower() for p in slug.split("/")]
        depth = len(parts)
        sort_key = (1, parts, 1)

    title = extract_title(full_path, filename)
    lastmod = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    return {
        "loc": loc,
        "path": path_part,
        "title": title,
        "depth": depth,
        "lastmod": lastmod,
        "sort_key": sort_key,
    }


entries = []

for root, dirs, files in os.walk("."):
    dirs[:] = [d for d in sorted(dirs) if d not in EXCLUDE_DIRS]
    for file in sorted(files):
        if not file.endswith(".html") or file in EXCLUDE_FILES:
            continue
        entries.append(build_entry(root, file))

# Sort so root (/) is first, then alphabetical tree order
entries.sort(key=lambda e: e["sort_key"])

lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:tsn="https://thssysnet.pw/ns/sitemap">',
]

for e in entries:
    lines.append("  <url>")
    lines.append(f"    <loc>{escape(e['loc'])}</loc>")
    lines.append(f"    <lastmod>{e['lastmod']}</lastmod>")
    lines.append(f"    <tsn:title>{escape(e['title'])}</tsn:title>")
    lines.append(f"    <tsn:path>{escape(e['path'])}</tsn:path>")
    lines.append(f"    <tsn:depth>{e['depth']}</tsn:depth>")
    lines.append("  </url>")

lines.append("</urlset>")

with open("sitemap.xml", "w", encoding="utf-8") as f:
    f.write("\n".join(lines) + "\n")
