<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="2.0"
  xmlns:html="http://www.w3.org/TR/REC-html40"
  xmlns:sitemap="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html xmlns="http://www.w3.org/1999/xhtml" lang="en">
      <head>
        <title>XML Sitemap - Yogi's Farms</title>
        <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <style type="text/css">
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            background: #f5f7f6;
            color: #253d4e;
            margin: 0;
            padding: 32px 20px;
          }
          .wrap {
            max-width: 1180px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 12px;
            box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
            overflow: hidden;
            border: 1px solid #e5ece8;
          }
          .header {
            padding: 28px 32px 22px;
            border-bottom: 1px solid #e5ece8;
            background: linear-gradient(180deg, #f2ffd6 0%, #ffffff 100%);
          }
          .header h1 {
            margin: 0 0 8px 0;
            font-size: 28px;
            font-weight: 700;
            color: #046938;
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .meta {
            font-size: 13px;
            color: #556b60;
            line-height: 1.6;
          }
          .meta code {
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            background: #eef4f0;
            padding: 2px 6px;
            border-radius: 4px;
            color: #046938;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13.5px;
          }
          thead th {
            text-align: left;
            padding: 12px 16px;
            font-size: 12px;
            font-weight: 700;
            text-transform: lowercase;
            letter-spacing: 0.02em;
            color: #046938;
            background: #f8fbf9;
            border-bottom: 1px solid #e5ece8;
          }
          tbody td {
            padding: 12px 16px;
            border-bottom: 1px solid #f0f4f1;
            vertical-align: middle;
          }
          tbody tr:nth-child(even) {
            background: #fbfdfb;
          }
          tbody tr:hover {
            background: #f2ffd6;
          }
          .idx {
            width: 48px;
            color: #8c9a92;
            text-align: right;
            font-variant-numeric: tabular-nums;
          }
          a.url-link {
            color: #0a6738;
            text-decoration: none;
            font-weight: 500;
            word-break: break-all;
          }
          a.url-link:hover {
            text-decoration: underline;
          }
          .badge {
            display: inline-block;
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            font-size: 12px;
            padding: 4px 10px;
            border-radius: 6px;
            background: #f1f5f3;
            border: 1px solid #e0e8e3;
            color: #344054;
            white-space: nowrap;
          }
          .badge-priority-high {
            background: #e6f6ec;
            border-color: #b7e1c6;
            color: #046938;
            font-weight: 700;
          }
          .footer {
            padding: 16px 32px;
            font-size: 12px;
            color: #7c8b82;
            text-align: center;
            background: #f8fbf9;
          }
          @media (max-width: 720px) {
            body { padding: 12px; }
            .header { padding: 20px; }
            thead th, tbody td { padding: 10px 8px; font-size: 12px; }
            .hide-sm { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="wrap">
          <div class="header">
            <h1>XML Sitemap</h1>
            <div class="meta">
              <div><code>&lt;?xml version="1.0" encoding="UTF-8"?&gt;</code> · Yogi's Farms (<code>sitemaps.org/schemas/sitemap/0.9</code>)</div>
              <div>Total pages: <strong><xsl:value-of select="count(sitemap:urlset/sitemap:url)"/></strong></div>
            </div>
          </div>
          <table>
            <thead>
              <tr>
                <th class="idx">#</th>
                <th>&lt;loc&gt;</th>
                <th class="hide-sm">&lt;lastmod&gt;</th>
                <th>&lt;priority&gt;</th>
              </tr>
            </thead>
            <tbody>
              <xsl:for-each select="sitemap:urlset/sitemap:url">
                <tr>
                  <td class="idx"><xsl:value-of select="position()"/></td>
                  <td>
                    <a class="url-link">
                      <xsl:attribute name="href">
                        <xsl:value-of select="sitemap:loc"/>
                      </xsl:attribute>
                      <xsl:value-of select="sitemap:loc"/>
                    </a>
                  </td>
                  <td class="hide-sm">
                    <xsl:choose>
                      <xsl:when test="sitemap:lastmod">
                        <span class="badge"><xsl:value-of select="sitemap:lastmod"/></span>
                      </xsl:when>
                      <xsl:otherwise>
                        <span class="badge">-</span>
                      </xsl:otherwise>
                    </xsl:choose>
                  </td>
                  <td>
                    <xsl:choose>
                      <xsl:when test="sitemap:priority = '1.0000' or sitemap:priority = '1.0' or sitemap:priority = '1'">
                        <span class="badge badge-priority-high"><xsl:value-of select="sitemap:priority"/></span>
                      </xsl:when>
                      <xsl:when test="sitemap:priority">
                        <span class="badge"><xsl:value-of select="sitemap:priority"/></span>
                      </xsl:when>
                      <xsl:otherwise>
                        <span class="badge">0.8000</span>
                      </xsl:otherwise>
                    </xsl:choose>
                  </td>
                </tr>
              </xsl:for-each>
            </tbody>
          </table>
          <div class="footer">
            Yogi's Farms Dynamic XML Sitemap
          </div>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
