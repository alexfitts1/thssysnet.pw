import os
from datetime import datetime, timezone

BASE_URL = "https://thssysnet.pw"
EXCLUDE_DIRS = {".git", ".github", "studyguides"}
EXCLUDE_FILES = {"404.html"}

urls = []

for root, dirs, files in os.walk("."):
    # Skip excluded folders
    dirs[:] = [d for d in sorted(dirs) if d not in EXCLUDE_DIRS]

    for file in sorted(files):
        if not file.endswith(".html") or file in EXCLUDE_FILES:
            continue

        rel_path = os.path.relpath(os.path.join(root, file), ".")
        rel_path = rel_path.replace(os.sep, "/")

        # Clean URLs: index.html -> /, tool.html -> /tool
        if rel_path == "index.html":
            loc = f"{BASE_URL}/"
        elif rel_path.endswith("/index.html"):
            loc = f"{BASE_URL}/{rel_path[:-10]}"
        else:
            loc = f"{BASE_URL}/{rel_path[:-5]}"

        lastmod = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        urls.append((loc, lastmod))

lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
]
for loc, lastmod in urls:
    lines.append("  <url>")
    lines.append(f"    <loc>{loc}</loc>")
    lines.append(f"    <lastmod>{lastmod}</lastmod>")
    lines.append("  </url>")
lines.append("</urlset>")

with open("sitemap.xml", "w", encoding="utf-8") as f:
    f.write("\n".join(lines) + "\n")
