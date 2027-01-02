import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import {
  buildRssXml,
  buildSitemapXml,
  createMarkdownCompiler,
  estimateReadingTime,
  extractSlug,
  parseMomentsFile,
  transformObsidianCallouts
} from "./build-content.mjs";

const root = p => new URL(`../${p}`, import.meta.url);

test("extractSlug strips ISO date prefix and normalizes case", () => {
  assert.equal(extractSlug("2027-01-02-HongMaple-V8.md"), "hongmaple-v8");
  assert.equal(extractSlug("notes.md"), "notes");
});

test("estimateReadingTime handles mixed CJK and English prose", () => {
  const res = estimateReadingTime("这是一段关于工程治理的中文测试文本".repeat(30) + " TypeScript React Vite");
  assert.ok(res.words > 400);
  assert.ok(res.minutes >= 2);
});

test("transformObsidianCallouts converts standard and collapsible callouts cleanly", () => {
  const noteHtml = transformObsidianCallouts("<blockquote>\n<p>[!tip] 构建技巧<br>使用编译期高亮。</p>\n</blockquote>");
  assert.match(noteHtml, /<aside class="callout callout-tip">/);
  assert.match(noteHtml, /构建技巧/);

  const foldHtml = transformObsidianCallouts("<blockquote>\n<p>[!warning]- 展开查看<br>注意事项</p>\n</blockquote>");
  assert.match(foldHtml, /<details class="callout callout-warning">/);
});

test("markdown compiler extracts TOC, wraps tables, detects Mermaid and parses monthly moments", () => {
  const compile = createMarkdownCompiler(null);
  const md = "## 架构设计\n\n### 子模块\n\n```mermaid\nflowchart LR\n  A-->B\n```\n\n| A | B |\n|---|---|\n| 1 | 2 |\n";
  const out = compile(md);
  assert.equal(out.hasMermaid, true);
  assert.equal(out.toc.length, 2);
  assert.equal(out.toc[0].level, 2);
  assert.equal(out.toc[1].level, 3);
  assert.match(out.html, /md-table-wrap/);
  assert.match(out.html, /data-mermaid-b64=/);

  const moments = parseMomentsFile(
    "2027-01.md",
    "---\nmonth: \"2027-01\"\n---\n\n## 2027-01-02 20:00 | #构建日志 #测试\n第一条随笔。\n\n## 2027-01-01 10:00 | #开源\n第二条随笔。\n",
    compile
  );
  assert.equal(moments.length, 2);
  assert.deepEqual(moments[0].tags, ["构建日志", "测试"]);
});

test("compiled content.json, rss.xml and sitemap.xml are present and valid", async () => {
  assert.equal(existsSync(root("src/generated/content.json")), true);
  assert.equal(existsSync(root("public/rss.xml")), true);
  assert.equal(existsSync(root("public/sitemap.xml")), true);

  const data = JSON.parse(await readFile(root("src/generated/content.json"), "utf8"));
  assert.ok(data.posts.length >= 3, "expected at least 3 starter posts");
  assert.ok(data.moments.length >= 4, "expected at least 4 starter moments");
  assert.ok(data.posts.some(p => p.hasMermaid), "expected at least one post with Mermaid diagram");
  assert.ok(data.posts.some(p => p.html.includes("callout-")), "expected Obsidian callout HTML");
  assert.ok(data.posts.some(p => p.html.includes("--shiki-dark")), "expected Shiki dual-theme HTML");

  const rss = await readFile(root("public/rss.xml"), "utf8");
  assert.match(rss, /<rss version="2\.0"/);
  assert.match(rss, /blog\.hongmaple\.top\/posts\//);

  const sampleSitemap = buildSitemapXml(data.posts);
  assert.match(sampleSitemap, /<urlset/);
  assert.match(buildRssXml(data.posts), /<channel>/);
});

test("Giscus comments & guestbook config binds verified hongmaple0820 repository ID and Discussion category IDs", async () => {
  const cfg = await readFile(root("src/data/giscus-config.ts"), "utf8");
  assert.match(cfg, /hongmaple0820\/hongmaple0820/);
  assert.match(cfg, /R_kgDOWmNHqw/);
  assert.match(cfg, /DIC_kwDOWmNHq84DPAcU/);
  assert.match(cfg, /DIC_kwDOWmNHq84DPAcV/);
});
