import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { renderProfileBanner } from "./profile-banner.mjs";
import {
  BLOG_BASE_URL,
  renderLatestPostsBlock,
  replaceBlogBlock
} from "./sync-blog-readme.mjs";
import { buildStaticRouteSpecs, injectRouteMeta } from "./prerender.mjs";

const root = p => new URL(`../${p}`, import.meta.url);

test("Dark & light adaptive Editorial Studio profile banners are self-contained and committed", async () => {
  const dark = renderProfileBanner("dark");
  const light = renderProfileBanner("light");
  for (const svg of [dark, light]) {
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="1200" height="300"/);
    assert.doesNotMatch(svg, /<script/i);
    assert.doesNotMatch(svg, /fonts\.googleapis/);
    assert.match(svg, /鸿枫 · HongMaple/);
    assert.match(svg, /blog\.hongmaple\.top/);
  }
  assert.match(dark, /#0b0f17/i);
  assert.match(light, /#f7f5f0/i);

  const norm = s => s.replaceAll("\r\n", "\n");
  assert.equal(norm(await readFile(root("assets/profile-banner-dark.svg"), "utf8")), norm(dark));
  assert.equal(norm(await readFile(root("assets/profile-banner-light.svg"), "utf8")), norm(light));
});

test("sync-blog-readme renders up to 5 latest posts, escapes unsafe text and validates markers", () => {
  const samplePosts = Array.from({ length: 7 }, (_, i) => ({
    slug: `post-${i + 1}`,
    title: i === 0 ? "Unsafe <Title> | Pipe" : `Post ${i + 1}`,
    date: `2027-01-0${i + 1}`,
    category: "工程架构",
    readingMinutes: 4
  }));
  const block = renderLatestPostsBlock(samplePosts, BLOG_BASE_URL, 5);
  const rows = block.split("\n").filter(l => l.startsWith("| `2027-"));
  assert.equal(rows.length, 5);
  assert.match(rows[0], /2027-01-07/, "posts must be sorted newest first");

  const unsafeBlock = renderLatestPostsBlock([samplePosts[0]], BLOG_BASE_URL, 5);
  assert.match(unsafeBlock, /&lt;Title&gt; \\\| Pipe/);

  const replaced = replaceBlogBlock("A\n<!-- BLOG:LATEST:START -->\nold\n<!-- BLOG:LATEST:END -->\nB", "NEW");
  assert.equal(replaced, "A\n<!-- BLOG:LATEST:START -->\nNEW\n<!-- BLOG:LATEST:END -->\nB");
  assert.throws(() => replaceBlogBlock("no markers", "x"), /marker pair/);
  assert.throws(
    () => replaceBlogBlock("<!-- BLOG:LATEST:END --><!-- BLOG:LATEST:START -->", "x"),
    /order is invalid/
  );
});

test("Refactored GitHub Profile README uses dark/light picture, interactive stage cards, latest posts, preserved work markers & zero mojibake", async () => {
  const readme = await readFile(root("README.md"), "utf8");
  assert.match(readme, /<picture>/);
  assert.match(readme, /prefers-color-scheme: dark/);
  assert.match(readme, /prefers-color-scheme: light/);
  assert.match(readme, /assets\/profile-banner-dark\.svg/);
  assert.match(readme, /assets\/profile-banner-light\.svg/);
  assert.match(readme, /assets\/stage-globe\.svg/);
  assert.match(readme, /assets\/stage-voice\.svg/);
  assert.match(readme, /assets\/star-map\.svg/);
  assert.match(readme, /<!-- BLOG:LATEST:START -->/);
  assert.match(readme, /<!-- BLOG:LATEST:END -->/);
  assert.match(readme, /<!-- WORKS:FEATURED:START -->/);
  assert.match(readme, /<!-- WORKS:ONLINE:START -->/);
  assert.match(readme, /blog\.hongmaple\.top/);
  assert.match(readme, /scale-os\.hongmaple\.top/);

  // Anti-mojibake regression guard (rejects corrupted Chinese turned into ??? or U+FFFD)
  assert.doesNotMatch(readme, /\?{3,}/, "README must not contain mojibake question-mark runs");
  assert.doesNotMatch(readme, /\uFFFD/, "README must not contain Unicode replacement characters");
  assert.match(readme, /## 关于我/);
  assert.match(readme, /## 交互舞台/);
  assert.match(readme, /## 最新文章/);
  assert.match(readme, /## 代表作品/);
  assert.match(readme, /## 开源数据/);
  assert.match(readme, /## 交流与联系/);

  // Ensure legacy clutter and unrequested guestbook sync are absent
  assert.doesNotMatch(readme, /holiday-scene\.svg/);
  assert.doesNotMatch(readme, /assets\/portals\//);
  assert.doesNotMatch(readme, /盛大烟花汇演/);
  assert.doesNotMatch(readme, /四季 3D 世界/);
});

test("Prerender helper injects canonical, OpenGraph, article meta and dist output contains static routes + 404.html", async () => {
  const base = '<!doctype html><html><head><meta name="description" content="old" /><title>Old</title></head><body><div id="root"></div></body></html>';
  const rendered = injectRouteMeta(base, {
    path: "/posts/demo",
    title: "Demo Title",
    description: "Demo Desc",
    ogType: "article",
    publishedTime: "2027-01-02T00:00:00+08:00",
    noscriptHtml: "<article><h1>Demo</h1></article>"
  });
  assert.match(rendered, /<title>Demo Title<\/title>/);
  assert.match(rendered, /og:type" content="article"/);
  assert.match(rendered, /rel="canonical" href="[^"]*\/posts\/demo"/);
  assert.match(rendered, /article:published_time/);
  assert.match(rendered, /<noscript data-prerender="true">/);

  const specs = buildStaticRouteSpecs({ posts: [{ slug: "alpha", title: "Alpha", summary: "S", date: "2027-01-02" }] });
  assert.ok(specs.some(s => s.path === "/works"));
  assert.ok(specs.some(s => s.path === "/posts/alpha"));

  // Verify dist artifacts if build has been executed
  if (existsSync(root("dist/index.html"))) {
    for (const rel of [
      "dist/404.html",
      "dist/works/index.html",
      "dist/blog/index.html",
      "dist/moments/index.html",
      "dist/guestbook/index.html",
      "dist/stats/index.html",
      "dist/posts/hongmaple-v8-architecture/index.html"
    ]) {
      assert.equal(existsSync(root(rel)), true, `missing prerendered file: ${rel}`);
    }
    const postHtml = await readFile(root("dist/posts/hongmaple-v8-architecture/index.html"), "utf8");
    assert.match(postHtml, /HongMaple v8 个人工作室架构笔记/);
    assert.match(postHtml, /og:type" content="article"/);
  }
});
