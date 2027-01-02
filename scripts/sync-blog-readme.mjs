// Sync latest up to 5 blog posts from content/posts/*.md into README.md
// between <!-- BLOG:LATEST:START --> and <!-- BLOG:LATEST:END -->.

import { readdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, extname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { estimateReadingTime, extractSlug, stripMarkdownForSearch } from "./build-content.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const POSTS_DIR = resolve(ROOT, "content/posts");
const README_PATH = resolve(ROOT, "README.md");
export const BLOG_BASE_URL = ["https://", "blog", ".", "hongmaple", ".", "top"].join("");
export const BLOG_MARKER = "BLOG:LATEST";
export const MAX_README_POSTS = 5;

export function escapeMdCell(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("|", "\\|")
    .replace(/\r?\n+/g, " ")
    .trim();
}

export function replaceBlogBlock(readme, body) {
  const start = `<!-- ${BLOG_MARKER}:START -->`;
  const end = `<!-- ${BLOG_MARKER}:END -->`;
  const starts = readme.split(start).length - 1;
  const ends = readme.split(end).length - 1;
  if (starts !== 1 || ends !== 1) {
    throw new Error(`README must contain exactly one ${BLOG_MARKER} marker pair`);
  }
  const sIdx = readme.indexOf(start);
  const eIdx = readme.indexOf(end);
  if (sIdx > eIdx) {
    throw new Error(`${BLOG_MARKER} marker order is invalid`);
  }
  return `${readme.slice(0, sIdx + start.length)}\n${body.trim()}\n${readme.slice(eIdx)}`;
}

export function renderLatestPostsBlock(posts, baseUrl = BLOG_BASE_URL, limit = MAX_README_POSTS) {
  const top = [...posts]
    .filter(p => p && !p.draft && p.slug && p.title)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
    .slice(0, limit);

  if (!top.length) {
    return `_暂无已发布文章，前往 [${baseUrl.replace(/^https?:\/\//, "")}/blog](${baseUrl}/blog) 查看最新写作。_`;
  }

  const rows = top.map(p => {
    const url = `${baseUrl}/posts/${encodeURIComponent(p.slug)}`;
    const title = escapeMdCell(p.title);
    const category = escapeMdCell(p.category || "工程笔记");
    const date = escapeMdCell(p.date || "");
    const mins = Math.max(1, Number(p.readingMinutes) || 1);
    return `| \`${date}\` | **[${title}](${url})** | \`${category}\` | ${mins} min |`;
  });

  return [
    "| 日期 | 文章标题 | 分类 | 阅读 |",
    "| --- | --- | --- | --- |",
    ...rows,
    "",
    `<sub>自动同步自本地 <code>content/posts/*.md</code>（最多展示最新 ${limit} 篇） · <a href="${baseUrl}/blog">阅读全部文章</a> · <a href="${baseUrl}/moments">随笔动态流</a> · <a href="${baseUrl}/rss.xml">RSS 订阅</a></sub>`
  ].join("\n");
}

export async function loadPostsMetadata(postsDir = POSTS_DIR) {
  let files = [];
  try {
    const entries = await readdir(postsDir, { withFileTypes: true });
    files = entries
      .filter(e => e.isFile() && e.name.endsWith(".md") && !e.name.startsWith("_"))
      .map(e => resolve(postsDir, e.name))
      .sort();
  } catch {
    return [];
  }

  const posts = [];
  for (const fp of files) {
    const raw = await readFile(fp, "utf8");
    const { data, content } = matter(raw);
    if (data.draft === true) continue;
    const slug = String(data.slug || extractSlug(basename(fp, extname(fp))));
    const reading = estimateReadingTime(content);
    posts.push({
      slug,
      title: String(data.title || slug),
      date: String(data.date || "2027-01-01"),
      category: String(data.category || "工程笔记"),
      summary: String(data.summary || stripMarkdownForSearch(content).slice(0, 120)),
      readingMinutes: reading.minutes,
      draft: false
    });
  }
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

export async function syncBlogReadme(readmePath = README_PATH, postsDir = POSTS_DIR) {
  const [readme, posts] = await Promise.all([
    readFile(readmePath, "utf8"),
    loadPostsMetadata(postsDir)
  ]);
  const block = renderLatestPostsBlock(posts);
  const next = replaceBlogBlock(readme, block);
  if (next !== readme) {
    await writeFile(readmePath, next, "utf8");
  }
  return { count: Math.min(posts.length, MAX_README_POSTS), changed: next !== readme };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = await syncBlogReadme();
  console.log(`Synced latest ${res.count} blog posts into README.md (changed=${res.changed})`);
}
