import { createServer } from "node:http";
import { mkdir, readFile, stat } from "node:fs/promises";
import { extname, resolve, join } from "node:path";
import { chromium } from "playwright";

const DIST_DIR = resolve("dist");
const OUT_DIR = resolve("artifacts/v8-stage2-smoke");
const BIND_HOST = ["127", "0", "0", "1"].join(".");
const GISCUS_HOST_PATTERN = "**/*" + ["giscus", "app"].join(".") + "/**";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg"
};

function startStaticServer() {
  return new Promise(resolveServer => {
    const server = createServer(async (req, res) => {
      const cleanPath = (req.url || "/").split("?")[0];
      let filePath = join(DIST_DIR, cleanPath === "/" ? "index.html" : cleanPath);
      try {
        const s = await stat(filePath);
        if (s.isDirectory()) filePath = join(filePath, "index.html");
      } catch {
        filePath = join(DIST_DIR, "index.html");
      }
      try {
        const buf = await readFile(filePath);
        res.writeHead(200, { "Content-Type": MIME[extname(filePath)] || "application/octet-stream" });
        res.end(buf);
      } catch {
        res.writeHead(404);
        res.end("Not found");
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

async function stubGiscusNetwork(context) {
  await context.route(GISCUS_HOST_PATTERN, route => {
    route.fulfill({
      status: 200,
      contentType: "application/javascript; charset=utf-8",
      body: "/* giscus client stubbed for deterministic local/CI smoke */"
    });
  });
}

async function run() {
  await mkdir(OUT_DIR, { recursive: true });
  const { server, url } = await startStaticServer();
  const browser = await launchBrowser();
  const errors = [];

  try {
    // 1. Desktop 1440x900: Blog search, Archive, Post detail (Shiki + Callout + Mermaid + TOC + Giscus), Moments, Guestbook
    const deskCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await stubGiscusNetwork(deskCtx);
    const page = await deskCtx.newPage();
    page.on("pageerror", err => errors.push(`[desktop] pageerror: ${err.message}`));
    page.on("console", msg => {
      if (msg.type() === "error") errors.push(`[desktop] console.error: ${msg.text()}`);
    });

    await page.goto(`${url}/blog`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-testid="blog-post-list"] .post-card');
    const postCount = await page.locator('[data-testid="blog-post-list"] .post-card').count();
    if (postCount < 3) throw new Error(`Expected >=3 posts on /blog, got ${postCount}`);

    // Full-text search
    await page.getByTestId("blog-search-input").fill("Shiki");
    await page.waitForTimeout(150);
    const filteredCount = await page.locator('[data-testid="blog-post-list"] .post-card').count();
    if (filteredCount !== 1) throw new Error(`Expected 1 post matching Shiki, got ${filteredCount}`);
    await page.getByTestId("blog-search-input").fill("");

    // Archive toggle
    await page.getByTestId("blog-view-archive").click();
    await page.waitForTimeout(150);
    if (!(await page.getByTestId("blog-archive-list").isVisible())) throw new Error("Archive list not visible");
    await page.screenshot({ path: join(OUT_DIR, "blog-archive-1440.png") });

    // Open HongMaple v8 architecture article directly
    await page.goto(`${url}/posts/hongmaple-v8-architecture`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('.mermaid-block[data-rendered="true"] svg', { timeout: 10000 });
    await page.waitForTimeout(250);
    const postCheck = await page.evaluate(() => {
      const script = document.querySelector('[data-testid="giscus-post"] script[data-repo-id]');
      return {
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
        tocLinks: document.querySelectorAll('[data-testid="post-toc"] .toc-link').length,
        callouts: document.querySelectorAll(".callout").length,
        shikiBlocks: document.querySelectorAll("pre.shiki").length,
        mermaidRendered: document.querySelectorAll('.mermaid-block[data-rendered="true"] svg').length,
        hasGiscus: Boolean(document.querySelector('[data-testid="giscus-post"]')),
        giscusRepoId: script?.getAttribute("data-repo-id") || "",
        giscusCategory: script?.getAttribute("data-category") || "",
        giscusCategoryId: script?.getAttribute("data-category-id") || "",
        giscusMapping: script?.getAttribute("data-mapping") || ""
      };
    });
    if (postCheck.scrollW > postCheck.clientW + 1) throw new Error(`Desktop post overflow: ${postCheck.scrollW}`);
    if (postCheck.tocLinks < 3) throw new Error(`Expected >=3 TOC links, got ${postCheck.tocLinks}`);
    if (postCheck.callouts < 2) throw new Error(`Expected >=2 Obsidian callouts, got ${postCheck.callouts}`);
    if (postCheck.shikiBlocks < 2) throw new Error(`Expected >=2 Shiki code blocks, got ${postCheck.shikiBlocks}`);
    if (postCheck.mermaidRendered < 1) throw new Error("Expected Mermaid SVG diagram to render");
    if (!postCheck.hasGiscus || postCheck.giscusRepoId !== "R_kgDOWmNHqw" || !postCheck.giscusCategoryId) {
      throw new Error(`Invalid Giscus post script injection: ${JSON.stringify(postCheck)}`);
    }
    if (postCheck.giscusMapping !== "pathname") {
      throw new Error(`Expected post Giscus mapping=pathname, got ${postCheck.giscusMapping}`);
    }
    await page.screenshot({ path: join(OUT_DIR, "post-detail-1440.png") });

    // Moments stream
    await page.goto(`${url}/moments`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-testid="moment-card"]');
    const momentCount = await page.locator('[data-testid="moment-card"]').count();
    if (momentCount < 4) throw new Error(`Expected >=4 moments, got ${momentCount}`);
    await page.screenshot({ path: join(OUT_DIR, "moments-1440.png") });

    // Guestbook
    await page.goto(`${url}/guestbook`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector('[data-testid="giscus-guestbook"] script[data-repo-id]', { state: "attached", timeout: 8000 });
    const guestbookGiscus = await page.evaluate(() => {
      const s = document.querySelector('[data-testid="giscus-guestbook"] script[data-repo-id]');
      return {
        repoId: s?.getAttribute("data-repo-id") || "",
        category: s?.getAttribute("data-category") || "",
        categoryId: s?.getAttribute("data-category-id") || "",
        mapping: s?.getAttribute("data-mapping") || "",
        term: s?.getAttribute("data-term") || ""
      };
    });
    if (guestbookGiscus.repoId !== "R_kgDOWmNHqw" || !guestbookGiscus.categoryId || guestbookGiscus.mapping !== "specific") {
      throw new Error(`Invalid Giscus guestbook script injection: ${JSON.stringify(guestbookGiscus)}`);
    }
    await page.screenshot({ path: join(OUT_DIR, "guestbook-1440.png") });
    await deskCtx.close();

    // 2. Mobile 390x844: Post detail with tables, code blocks, Mermaid & zero horizontal overflow
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await stubGiscusNetwork(mobCtx);
    const mob = await mobCtx.newPage();
    mob.on("pageerror", err => errors.push(`[mobile-390] pageerror: ${err.message}`));
    await mob.goto(`${url}/posts/hongmaple-v8-architecture`, { waitUntil: "domcontentloaded" });
    await mob.waitForSelector('.mermaid-block[data-rendered="true"] svg', { timeout: 10000 });
    await mob.waitForTimeout(200);
    const mobCheck = await mob.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth
    }));
    if (mobCheck.scrollW > mobCheck.clientW + 1) {
      throw new Error(`[mobile-390 post] Horizontal overflow: ${mobCheck.scrollW} > ${mobCheck.clientW}`);
    }
    await mob.screenshot({ path: join(OUT_DIR, "post-mobile-390.png") });

    // Verify RSS XML served cleanly
    const rssRes = await mob.request.get(`${url}/rss.xml`);
    if (rssRes.status() !== 200 || !(await rssRes.text()).includes("<rss version=")) {
      throw new Error("RSS feed failed to serve cleanly");
    }
    await mobCtx.close();

    if (errors.length) throw new Error(`Browser errors:\n${errors.join("\n")}`);
    console.log(
      "PASS: HongMaple v8 Stage 2 smoke verified!",
      JSON.stringify({ postCount, momentCount, postCheck, guestbookGiscus, mobCheck }, null, 2)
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
