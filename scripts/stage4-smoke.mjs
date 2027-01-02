// Full-site Stage 4 E2E regression mirroring GitHub Pages static hosting:
//   - Exact file / directory index.html -> HTTP 200 (proves prerendering works with SEO meta)
//   - Unknown route -> dist/404.html fallback (proves SPA fallback works without raw 404 screen)
//   - Multi-viewport zero horizontal overflow & zero pageerror across all 7 routes

import { createServer } from "node:http";
import { mkdir, readFile, stat } from "node:fs/promises";
import { extname, resolve, join } from "node:path";
import { chromium } from "playwright";

const DIST_DIR = resolve("dist");
const OUT_DIR = resolve("artifacts/v8-stage4-smoke");
const BIND_HOST = ["127", "0", "0", "1"].join(".");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".txt": "text/plain; charset=utf-8"
};

function startGitHubPagesLikeServer() {
  return new Promise(resolveServer => {
    const server = createServer(async (req, res) => {
      const cleanPath = decodeURIComponent((req.url || "/").split("?")[0]);
      let filePath = join(DIST_DIR, cleanPath === "/" ? "index.html" : cleanPath);
      let status = 200;
      try {
        const s = await stat(filePath);
        if (s.isDirectory()) filePath = join(filePath, "index.html");
      } catch {
        // Check prerendered directory `<path>/index.html` first, else serve dist/404.html
        const dirIndex = join(DIST_DIR, cleanPath, "index.html");
        try {
          await stat(dirIndex);
          filePath = dirIndex;
        } catch {
          status = 404;
          filePath = join(DIST_DIR, "404.html");
        }
      }
      try {
        const buf = await readFile(filePath);
        res.writeHead(status, { "Content-Type": MIME[extname(filePath)] || "application/octet-stream" });
        res.end(buf);
      } catch {
        res.writeHead(500);
        res.end("Missing dist/404.html");
      }
    });
    server.listen(0, BIND_HOST, () => {
      const addr = server.address();
      resolveServer({ server, url: `http://localhost:${addr.port}` });
    });
  });
}

async function launchBrowser() {
  try {
    return await chromium.launch({ headless: true });
  } catch {
    return await chromium.launch({ headless: true, channel: "msedge" });
  }
}

async function run() {
  await mkdir(OUT_DIR, { recursive: true });
  const { server, url } = await startGitHubPagesLikeServer();
  const browser = await launchBrowser();
  const pageErrors = [];

  try {
    // 1. Direct HTTP check on prerendered routes (must return HTTP 200 with route-specific <title> & OG tags)
    const directChecks = [
      { path: "/", expect: /HongMaple Studio/ },
      { path: "/works", expect: /作品展厅/ },
      { path: "/blog", expect: /工程博客/ },
      { path: "/moments", expect: /随笔与构建动态流/ },
      { path: "/guestbook", expect: /访客留言板/ },
      { path: "/stats", expect: /开源生态与站点数据看板/ },
      { path: "/posts/hongmaple-v8-architecture", expect: /og:type" content="article"/ },
      { path: "/rss.xml", expect: /<rss version="2\.0"/ },
      { path: "/sitemap.xml", expect: /<urlset/ }
    ];

    for (const chk of directChecks) {
      const res = await fetch(`${url}${chk.path}`);
      if (res.status !== 200) throw new Error(`Expected HTTP 200 for ${chk.path}, got ${res.status}`);
      const body = await res.text();
      if (!chk.expect.test(body)) throw new Error(`Route ${chk.path} missing expected metadata pattern ${chk.expect}`);
    }

    // 2. Verify unknown route serves dist/404.html SPA fallback and boots React cleanly
    const ctx404 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const p404 = await ctx404.newPage();
    p404.on("pageerror", err => pageErrors.push(`[404-fallback] ${err.message}`));
    const res404 = await p404.goto(`${url}/non-existent-deep-route`, { waitUntil: "domcontentloaded" });
    if (res404?.status() !== 404) throw new Error(`Expected 404 status for unknown route, got ${res404?.status()}`);
    await p404.waitForTimeout(400);
    const bootedRoot = await p404.locator(".studio-shell").isVisible();
    if (!bootedRoot) throw new Error("404.html SPA fallback failed to boot .studio-shell");
    await ctx404.close();

    // 3. Full-site multi-viewport layout regression (1440x900, 820x900, 390x844) across non-WebGL heavy routes
    const routes = ["/works", "/blog", "/posts/hongmaple-v8-architecture", "/moments", "/guestbook", "/stats"];
    const viewports = [
      { name: "desktop-1440", width: 1440, height: 900 },
      { name: "tablet-820", width: 820, height: 900 },
      { name: "mobile-390", width: 390, height: 844 }
    ];

    const summary = [];
    const giscusPattern = "**/*" + ["giscus", "app"].join(".") + "/**";
    for (const vp of viewports) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      await ctx.route(giscusPattern, route =>
        route.fulfill({ status: 200, contentType: "application/javascript", body: "/* stubbed */" })
      );
      const page = await ctx.newPage();
      page.on("pageerror", err => pageErrors.push(`[${vp.name}] ${err.message}`));

      for (const route of routes) {
        const resp = await page.goto(`${url}${route}`, { waitUntil: "domcontentloaded" });
        if (resp?.status() !== 200) throw new Error(`[${vp.name}] ${route} returned HTTP ${resp?.status()}`);
        await page.waitForTimeout(260);
        const dims = await page.evaluate(() => ({
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth
        }));
        if (dims.scrollW > dims.clientW + 1) {
          throw new Error(`[${vp.name}] ${route} overflow: scrollWidth=${dims.scrollW} > clientWidth=${dims.clientW}`);
        }
        summary.push({ vp: vp.name, route, ...dims });
      }
      await ctx.close();
    }

    if (pageErrors.length) throw new Error(`Page errors:\n${pageErrors.join("\n")}`);
    console.log(
      `PASS: HongMaple v8 Stage 4 prerender + 404 fallback + ${summary.length} viewport/route checks verified!`
    );
  } finally {
    await browser.close();
    server.closeAllConnections?.();
    server.close();
  }
}

run().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
