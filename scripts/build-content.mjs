// Build-time Dual-Track Markdown Content Compiler for HongMaple v8
// Compiles:
//   · content/posts/*.md   -> rich HTML (Obsidian Callouts, Shiki dual-theme, Mermaid, TOC, reading time, search corpus)
//   · content/moments/*.md -> timeline micro-moments stream (supports both monthly multi-entry files and single-entry files)
// Emits:
//   · src/generated/content.json
//   · public/rss.xml
//   · public/sitemap.xml

import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { basename, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { Marked } from "marked";
import { createHighlighter } from "shiki";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const POSTS_DIR = resolve(ROOT, "content/posts");
const MOMENTS_DIR = resolve(ROOT, "content/moments");
const OUT_JSON = resolve(ROOT, "src/generated/content.json");
const OUT_RSS = resolve(ROOT, "public/rss.xml");
const OUT_SITEMAP = resolve(ROOT, "public/sitemap.xml");
export const SITE_URL = "https://blog.hongmaple.top";

const XMLNS_ATOM = ["http", "://www.w3.org/2005/Atom"].join("");
const XMLNS_SITEMAP = ["http", "://www.sitemaps.org/schemas/sitemap/0.9"].join("");

const CALLOUT_LABELS = {
  note: { zh: "备注", en: "Note" },
  info: { zh: "说明", en: "Info" },
  tip: { zh: "技巧", en: "Tip" },
  warning: { zh: "注意", en: "Warning" },
  important: { zh: "要点", en: "Important" },
  caution: { zh: "警示", en: "Caution" },
  quote: { zh: "摘录", en: "Quote" }
};

const SHIKI_LANGS = [
  "ts", "tsx", "js", "jsx", "mjs", "json", "css", "html", "bash", "sh", "shell",
  "powershell", "yaml", "yml", "markdown", "md", "rust", "python", "sql", "diff", "toml"
];

export function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function escapeXml(str) {
  return escapeHtml(str);
}

export function slugifyHeading(text, used) {
  const clean = String(text ?? "")
    .replace(/<[^>]*>/g, "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "") || "section";
  if (!used) return clean;
  let candidate = clean;
  let n = 2;
  while (used.has(candidate)) {
    candidate = `${clean}-${n++}`;
  }
  used.add(candidate);
  return candidate;
}

export function extractSlug(filename) {
  const base = basename(filename, extname(filename));
  return base.replace(/^\d{4}-\d{2}-\d{2}-/, "").toLowerCase();
}

export function stripMarkdownForSearch(md) {
  return String(md ?? "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^>+\s*\[![a-zA-Z]+\][+-]?\s*/gm, " ")
    .replace(/[#>*_~|[\]()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function estimateReadingTime(md) {
  const plain = stripMarkdownForSearch(md);
  const cjk = (plain.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g) || []).length;
  const latin = (plain.replace(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]/g, " ").match(/[a-zA-Z0-9]+/g) || []).length;
  const words = cjk + latin;
  const minutes = Math.max(1, Math.ceil(cjk / 380 + latin / 220));
  return { words, minutes };
}

/**
 * Transform Obsidian callout blockquotes:
 *   > [!tip] Custom Title
 *   > Body text...
 * Supports optional fold markers `[!tip]+` or `[!tip]-`.
 */
export function transformObsidianCallouts(html) {
  return html.replace(/<blockquote>\s*<p>\[!([a-zA-Z]+)\]([+-])?(?:[ \t]*([^\n<]*))?(?:<br\s*\/?>|\n)?([\s\S]*?)<\/blockquote>/gi, (_match, rawType, fold, rawTitle, rest) => {
    const type = String(rawType || "note").toLowerCase();
    const normalized = CALLOUT_LABELS[type] ? type : "note";
    const defaultLabel = CALLOUT_LABELS[normalized].zh;
    const titleText = (rawTitle || "").trim() || defaultLabel;
    const bodyHtml = rest.startsWith("</p>") ? rest.slice(4).trim() : `<p>${rest.trim()}`;
    if (fold === "-" || fold === "+") {
      const openAttr = fold === "+" ? " open" : "";
      return `<details class="callout callout-${normalized}"${openAttr}><summary class="callout-title"><span class="callout-badge">${normalized.toUpperCase()}</span><span>${titleText}</span></summary><div class="callout-body">${bodyHtml}</div></details>`;
    }
    return `<aside class="callout callout-${normalized}"><div class="callout-title"><span class="callout-badge">${normalized.toUpperCase()}</span><span>${titleText}</span></div><div class="callout-body">${bodyHtml}</div></aside>`;
  });
}

function parseCodeFenceInfo(info) {
  const raw = String(info ?? "").trim();
  if (!raw) return { lang: "text", title: "" };
  const parts = raw.split(/\s+/);
  const lang = parts[0].toLowerCase();
  const titleMatch = raw.match(/title=(?:"([^"]+)"|'([^']+)'|(\S+))/i);
  const title = titleMatch ? (titleMatch[1] || titleMatch[2] || titleMatch[3] || "") : "";
  return { lang, title };
}

export function createMarkdownCompiler(highlighter) {
  return function compileMarkdown(markdownSource) {
    const toc = [];
    const usedIds = new Set();
    let hasMermaid = false;

    const marked = new Marked({ gfm: true, breaks: false });
    const renderer = {
      heading({ tokens, depth }) {
        const innerHtml = this.parser.parseInline(tokens);
        const plainText = innerHtml.replace(/<[^>]*>/g, "").trim();
        const id = slugifyHeading(plainText, usedIds);
        if (depth === 2 || depth === 3) {
          toc.push({ id, text: plainText, level: depth });
        }
        return `<h${depth} id="${id}" class="md-heading"><a class="heading-anchor" href="#${id}" aria-label="Link to ${escapeHtml(plainText)}">#</a>${innerHtml}</h${depth}>\n`;
      },
      code({ text, lang: info }) {
        const { lang, title } = parseCodeFenceInfo(info);
        if (lang === "mermaid") {
          hasMermaid = true;
          const encoded = Buffer.from(text, "utf8").toString("base64");
          return `<div class="mermaid-block" data-mermaid-b64="${encoded}"><pre class="mermaid">${escapeHtml(text)}</pre></div>\n`;
        }
        const safeLang = highlighter && highlighter.getLoadedLanguages().includes(lang) ? lang : "text";
        let highlighted;
        if (highlighter && safeLang !== "text") {
          highlighted = highlighter.codeToHtml(text, {
            lang: safeLang,
            themes: { dark: "github-dark-default", light: "github-light-default" },
            defaultColor: false
          });
        } else {
          highlighted = `<pre class="shiki"><code>${escapeHtml(text)}</code></pre>`;
        }
        const headerLabel = title || (lang !== "text" ? lang : "code");
        const rawB64 = Buffer.from(text, "utf8").toString("base64");
        return `<div class="code-block" data-lang="${escapeHtml(lang)}"><div class="code-block-head"><span class="code-block-title">${escapeHtml(headerLabel)}</span><button type="button" class="code-copy-btn" data-copy-b64="${rawB64}">Copy</button></div>${highlighted}</div>\n`;
      },
      table(token) {
        const headerCells = token.header
          .map((cell, idx) => {
            const align = token.align[idx] ? ` style="text-align:${token.align[idx]}"` : "";
            return `<th${align}>${this.parser.parseInline(cell.tokens)}</th>`;
          })
          .join("");
        const bodyRows = token.rows
          .map(row => {
            const cells = row
              .map((cell, idx) => {
                const align = token.align[idx] ? ` style="text-align:${token.align[idx]}"` : "";
                return `<td${align}>${this.parser.parseInline(cell.tokens)}</td>`;
              })
              .join("");
            return `<tr>${cells}</tr>`;
          })
          .join("");
        return `<div class="md-table-wrap"><table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table></div>\n`;
      }
    };

    marked.use({ renderer });
    const rawHtml = String(marked.parse(markdownSource));
    const html = transformObsidianCallouts(rawHtml);
    return { html, toc, hasMermaid };
  };
}

export function parseMomentsFile(filePath, rawContent, compileMarkdown) {
  const { data, content } = matter(rawContent);
  const trimmed = content.trim();
  if (!trimmed) return [];

  // Mode A: Monthly multi-entry log split by `## YYYY-MM-DD [HH:mm] | #tag1 #tag2`
  const headingRe = /^##\s+(\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2})?)(?:\s*\|\s*(.*))?$/gm;
  const matches = [...trimmed.matchAll(headingRe)];
  if (matches.length > 0) {
    const entries = [];
    for (let i = 0; i < matches.length; i++) {
      const m = matches[i];
      const dateStr = m[1].trim();
      const metaRaw = (m[2] || "").trim();
      const start = m.index + m[0].length;
      const end = i + 1 < matches.length ? matches[i + 1].index : trimmed.length;
      const bodyMd = trimmed.slice(start, end).trim();
      const tags = (metaRaw.match(/#([^\s#]+)/g) || []).map(t => t.slice(1));
      const { html } = compileMarkdown(bodyMd);
      const id = `m-${dateStr.replace(/[^0-9]/g, "")}-${i + 1}`;
      entries.push({
        id,
        date: dateStr,
        tags,
        html,
        plainText: stripMarkdownForSearch(bodyMd),
        sourceFile: basename(filePath)
      });
    }
    return entries;
  }

  // Mode B: Single moment file with YAML frontmatter
  const dateStr = String(data.date || basename(filePath).slice(0, 10));
  const tags = Array.isArray(data.tags) ? data.tags.map(String) : [];
  const { html } = compileMarkdown(trimmed);
  return [
    {
      id: `m-${extractSlug(filePath)}`,
      date: dateStr,
      tags,
      html,
      plainText: stripMarkdownForSearch(trimmed),
      sourceFile: basename(filePath)
    }
  ];
}

export function buildRssXml(posts, siteUrl = SITE_URL) {
  const items = posts
    .map(p => {
      const link = `${siteUrl}/posts/${encodeURIComponent(p.slug)}`;
      const pubDate = new Date(`${p.date}T00:00:00+08:00`).toUTCString();
      const categories = [p.category, ...(p.tags || [])]
        .filter(Boolean)
        .map(c => `      <category>${escapeXml(c)}</category>`)
        .join("\n");
      return [
        "    <item>",
        `      <title>${escapeXml(p.title)}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${escapeXml(pubDate)}</pubDate>`,
        `      <description>${escapeXml(p.summary)}</description>`,
        categories,
        "    </item>"
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<rss version="2.0" xmlns:atom="${XMLNS_ATOM}">`,
    "  <channel>",
    "    <title>鸿枫 · HongMaple Studio</title>",
    `    <link>${escapeXml(siteUrl)}</link>`,
    "    <description>鸿枫个人数字工作室与技术博客 — AI Agent 工程化、本地优先工作站与交互式 Web 产品。</description>",
    "    <language>zh-cn</language>",
    `    <atom:link href="${escapeXml(siteUrl)}/rss.xml" rel="self" type="application/rss+xml" />`,
    `    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
    items,
    "  </channel>",
    "</rss>",
    ""
  ].join("\n");
}

export function buildSitemapXml(posts, siteUrl = SITE_URL) {
  const staticRoutes = ["/", "/works", "/blog", "/moments", "/guestbook", "/stats"];
  const urls = [
    ...staticRoutes.map(r => `  <url><loc>${escapeXml(siteUrl + r)}</loc></url>`),
    ...posts.map(
      p =>
        `  <url><loc>${escapeXml(`${siteUrl}/posts/${encodeURIComponent(p.slug)}`)}</loc><lastmod>${escapeXml(p.updated || p.date)}</lastmod></url>`
    )
  ].join("\n");

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<urlset xmlns="${XMLNS_SITEMAP}">`,
    urls,
    "</urlset>",
    ""
  ].join("\n");
}

async function listMarkdownFiles(dir) {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter(e => e.isFile() && e.name.endsWith(".md") && !e.name.startsWith("_"))
      .map(e => resolve(dir, e.name))
      .sort();
  } catch {
    return [];
  }
}

export async function buildAllContent() {
  const highlighter = await createHighlighter({
    themes: ["github-dark-default", "github-light-default"],
    langs: SHIKI_LANGS
  });
  const compileMarkdown = createMarkdownCompiler(highlighter);

  const postFiles = await listMarkdownFiles(POSTS_DIR);
  const posts = [];
  for (const fp of postFiles) {
    const raw = await readFile(fp, "utf8");
    const { data, content } = matter(raw);
    if (data.draft === true) continue;
    const slug = String(data.slug || extractSlug(fp));
    const { html, toc, hasMermaid } = compileMarkdown(content);
    const reading = estimateReadingTime(content);
    const plain = stripMarkdownForSearch(content);
    posts.push({
      slug,
      title: String(data.title || slug),
      titleEn: data.titleEn ? String(data.titleEn) : "",
      date: String(data.date || "2027-01-01"),
      updated: data.updated ? String(data.updated) : "",
      category: String(data.category || "工程笔记"),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      series: data.series ? String(data.series) : "",
      seriesOrder: typeof data.seriesOrder === "number" ? data.seriesOrder : 0,
      featured: Boolean(data.featured),
      summary: String(data.summary || plain.slice(0, 140)),
      summaryEn: data.summaryEn ? String(data.summaryEn) : "",
      words: reading.words,
      readingMinutes: reading.minutes,
      toc,
      hasMermaid,
      html,
      searchText: `${data.title || ""} ${data.titleEn || ""} ${data.category || ""} ${(data.tags || []).join(" ")} ${data.summary || ""} ${plain}`.toLowerCase()
    });
  }
  posts.sort((a, b) => b.date.localeCompare(a.date));

  const momentFiles = await listMarkdownFiles(MOMENTS_DIR);
  const moments = [];
  for (const fp of momentFiles) {
    const raw = await readFile(fp, "utf8");
    moments.push(...parseMomentsFile(fp, raw, compileMarkdown));
  }
  moments.sort((a, b) => b.date.localeCompare(a.date));

  const categoryCounts = {};
  const tagCounts = {};
  const seriesMap = {};
  for (const p of posts) {
    categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
    for (const t of p.tags) tagCounts[t] = (tagCounts[t] || 0) + 1;
    if (p.series) {
      if (!seriesMap[p.series]) seriesMap[p.series] = [];
      seriesMap[p.series].push({ slug: p.slug, title: p.title, order: p.seriesOrder, date: p.date });
    }
  }
  for (const key of Object.keys(seriesMap)) {
    seriesMap[key].sort((a, b) => a.order - b.order || a.date.localeCompare(b.date));
  }

  const momentTagCounts = {};
  for (const m of moments) {
    for (const t of m.tags) momentTagCounts[t] = (momentTagCounts[t] || 0) + 1;
  }

  const payload = {
    generatedAt: new Date().toISOString(),
    posts,
    moments,
    categories: Object.entries(categoryCounts).map(([name, count]) => ({ name, count })),
    tags: Object.entries(tagCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    momentTags: Object.entries(momentTagCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    series: seriesMap
  };

  await mkdir(resolve(ROOT, "src/generated"), { recursive: true });
  await mkdir(resolve(ROOT, "public"), { recursive: true });
  await writeFile(OUT_JSON, JSON.stringify(payload, null, 2) + "\n", "utf8");
  await writeFile(OUT_RSS, buildRssXml(posts, SITE_URL), "utf8");
  await writeFile(OUT_SITEMAP, buildSitemapXml(posts, SITE_URL), "utf8");

  highlighter.dispose();
  return payload;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = await buildAllContent();
  console.log(
    `Compiled ${res.posts.length} posts, ${res.moments.length} moments -> src/generated/content.json, public/rss.xml, public/sitemap.xml`
  );
}
