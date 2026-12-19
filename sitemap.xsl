<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="2.0"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
  xmlns:sitemap="http://www.sitemaps.org/schemas/sitemap/0.9">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>

  <xsl:template match="/">
    <html lang="en">
      <head>
        <meta charset="UTF-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <title>Thssysnet Sitemap</title>
        <link rel="icon" type="image/png" href="/logo.png"/>
        <link rel="stylesheet" href="/styles.css"/>
        <style>
          table {
            width: 100%;
            border-collapse: collapse;
            font-family: var(--mono);
            font-size: 0.88rem;
          }
          th {
            text-align: left;
            font-size: 0.72rem;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: var(--muted);
            padding: 10px 14px;
            border-bottom: 1px solid var(--border);
          }
          td {
            padding: 12px 14px;
            border-bottom: 1px solid var(--border);
            color: var(--text);
          }
          tr:last-child td { border-bottom: none; }
          tr:hover td { background: var(--panel-alt); }
          td a {
            color: var(--text);
            text-decoration: none;
          }
          td a:hover { color: var(--accent); }
          .date-cell {
            color: var(--muted);
            white-space: nowrap;
            width: 140px;
          }
        </style>
      </head>
      <body>
        <div class="shell">
          <header class="topbar">
            <div class="brand">
              <a class="home-link" href="/">← Home</a>
              <h1>Thssysnet Sitemap</h1>
            </div>
          </header>

          <main class="main">
            <section class="card">
              <div class="section-label">
                XML Sitemap // <xsl:value-of select="count(sitemap:urlset/sitemap:url)"/> URLs
              </div>
              <table>
                <thead>
                  <tr>
                    <th>URL</th>
                    <th>Last Modified</th>
                  </tr>
                </thead>
                <tbody>
                  <xsl:for-each select="sitemap:urlset/sitemap:url">
                    <tr>
                      <td>
                        <a href="{sitemap:loc}">
                          <xsl:value-of select="sitemap:loc"/>
                        </a>
                      </td>
                      <td class="date-cell">
                        <xsl:value-of select="sitemap:lastmod"/>
                      </td>
                    </tr>
                  </xsl:for-each>
                </tbody>
              </table>
            </section>
          </main>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
