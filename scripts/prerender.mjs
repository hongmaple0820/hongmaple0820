// Static Route Prerender & GitHub Pages 404 SPA Fallback Generator for HongMaple v8.
// Runs immediately after `vite build` to emit per-route HTML with accurate SEO/OpenGraph metadata
// and a clean dist/404.html fallback so direct links & browser refreshes never 404 on GitHub Pages.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DIST_DIR = resolve(ROOT, "dist");
const CONTENT_JSON = resolve(ROOT, "src/generated/content.json");
export const SITE_URL = ["https://", "blog", ".", "hongmaple", ".", "top"].join("");

export function escapeAttr(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function injectRouteMeta(baseHtml, meta) {
  const title = escapeAttr(meta.title);
  const desc = escapeAttr(meta.description);
  const canonical = escapeAttr(`${SITE_URL}${meta.path === "/" ? "/" : meta.path}`);
  const ogType = escapeAttr(meta.ogType || "website");

  let html = baseHtml
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${desc}" />`
    );

  const headExtra = [
    `    <link rel="canonical" href="${canonical}" />`,
    `    <meta property="og:site_name" content="鸿枫 · HongMaple Studio" />`,
    `    <meta property="og:type" content="${ogType}" />`,
    `    <meta property="og:title" content="${title}" />`,
    `    <meta property="og:description" content="${desc}" />`,
    `    <meta property="og:url" content="${canonical}" />`,
    `    <meta name="twitter:card" content="summary" />`,
    `    <meta name="twitter:title" content="${title}" />`,
    `    <meta name="twitter:description" content="${desc}" />`,
    meta.publishedTime ? `    <meta property="article:published_time" content="${escapeAttr(meta.publishedTime)}" />` : ""
  ]
    .filter(Boolean)
    .join("\n");

  // Strip any previously injected prerender block if re-run idempotently
  html = html.replace(/\s*<!-- PRERENDER:META:START -->[\s\S]*?<!-- PRERENDER:META:END -->/g, "");
  html = html.replace(
    /<\/head>/i,
    `\n    <!-- PRERENDER:META:START -->\n${headExtra}\n    <!-- PRERENDER:META:END -->\n  </head>`
  );

  if (meta.noscriptHtml) {
    html = html.replace(/\s*<noscript data-prerender="true">[\s\S]*?<\/noscript>/g, "");
    html = html.replace(
      /<div id="root"><\/div>/i,
      `<div id="root"></div>\n    <noscript data-prerender="true">${meta.noscriptHtml}</noscript>`
    );
  }

  return html;
}

export function buildStaticRouteSpecs(content) {
  const posts = Array.isArray(content?.posts) ? content.posts : [];
  const staticRoutes = [
    {
      path: "/",
      title: "鸿枫 · HongMaple Studio — 个人数字工作室与技术博客",
      description:
        "独立开发者鸿枫的个人数字工作室与技术博客：4K 实时物理 3D 地球仪、14 星双环作品星图、工程文章、随笔动态流与开源数据看板。"
    },
    {
      path: "/works",
      title: "作品展厅 · 14 件开源与在线作品 | 鸿枫 HongMaple Studio",
      description:
        "7 件开源核心基础设施（SCALE Engine、Memloom、MapleOS 等）与 7 件在线交互应用，支持画廊卡片与 14 星 3D 星图双视图切换。"
    },
    {
      path: "/blog",
      title: "工程博客 | 鸿枫 HongMaple Studio",
      description:
        "关于 AI Agent 工程治理、本地优先工作站、WebGL 渲染与独立产品开发的深度工程文章与年度复盘。"
    },
    {
      path: "/moments",
      title: "随笔与构建动态流 | 鸿枫 HongMaple Studio",
      description:
        "开发排障手记、版本发布日志与独立开发者日常思考的轻量微记录流。"
    },
    {
      path: "/guestbook",
      title: "访客留言板 | 鸿枫 HongMaple Studio",
      description:
        "基于 GitHub Discussions (Giscus) 的零运维访客留言空间，欢迎交流工程实践、开源协作与友链。"
    },
    {
      path: "/stats",
      title: "开源生态与站点数据看板 | 鸿枫 HongMaple Studio",
      description:
        "基于 GitHub GraphQL 同步的 52 周提交热力图、语言占比、仓库排行与零 Cookie 双源实时访问统计。"
    }
  ];

  const postRoutes = posts.map(p => ({
    path: `/posts/${encodeURIComponent(p.slug)}`,
    fsSubPath: `posts/${p.slug}`,
    title: `${p.title} | 鸿枫 HongMaple Studio`,
    description: p.summary || p.title,
    ogType: "article",
    publishedTime: p.date ? `${p.date}T00:00:00+08:00` : "",
    noscriptHtml: `<article><h1>${escapeAttr(p.title)}</h1><p>${escapeAttr(p.summary || "")}</p></article>`
  }));

  return [...staticRoutes, ...postRoutes];
}

export async function prerenderDist(distDir = DIST_DIR, contentPath = CONTENT_JSON) {
  const [baseHtml, contentRaw] = await Promise.all([
    readFile(resolve(distDir, "index.html"), "utf8"),
    readFile(contentPath, "utf8")
  ]);
  const content = JSON.parse(contentRaw);
  const routes = buildStaticRouteSpecs(content);
  const emitted = [];

  for (const spec of routes) {
    const html = injectRouteMeta(baseHtml, spec);
    if (spec.path === "/") {
      await writeFile(resolve(distDir, "index.html"), html, "utf8");
      emitted.push("index.html");
    } else {
      const relDir = spec.fsSubPath || spec.path.replace(/^\/+/, "");
      const targetDir = resolve(distDir, relDir);
      await mkdir(targetDir, { recursive: true });
      await writeFile(resolve(targetDir, "index.html"), html, "utf8");
      emitted.push(`${relDir}/index.html`);
    }
  }

  // Emit GitHub Pages SPA 404.html fallback (serves app seamlessly for any client route)
  const fallbackHtml = injectRouteMeta(baseHtml, {
    path: "/",
    title: "鸿枫 · HongMaple Studio",
    description: "鸿枫个人数字工作室与技术博客"
  });
  await writeFile(resolve(distDir, "404.html"), fallbackHtml, "utf8");
  emitted.push("404.html");

  return emitted;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = await prerenderDist();
  console.log(`Prerendered ${files.length} static routes + 404.html -> dist/ (${files.join(", ")})`);
}
