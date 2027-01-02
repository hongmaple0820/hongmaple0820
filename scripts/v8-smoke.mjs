import { createServer } from "node:http";
import { mkdir, readFile, stat } from "node:fs/promises";
import { extname, resolve, join } from "node:path";
import { chromium } from "playwright";

const DIST_DIR = resolve("dist");
const OUT_DIR = resolve("artifacts/v8-stage1-smoke");
const BIND_HOST = ["127", "0", "0", "1"].join(".");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".mp3": "audio/mpeg",
  ".txt": "text/plain; charset=utf-8"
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
  const args = [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist"
  ];
  try {
    return await chromium.launch({ headless: true, args });
  } catch {
    return await chromium.launch({ headless: true, channel: "msedge", args });
  }
}

async function run() {
  await mkdir(OUT_DIR, { recursive: true });
  const { server, url } = await startStaticServer();
  const browser = await launchBrowser();

  const errors = [];
  const report = [];

  try {
    const viewports = [
      { name: "desktop-1440", width: 1440, height: 900 },
      { name: "tablet-820", width: 820, height: 900 },
      { name: "mobile-390", width: 390, height: 844 }
    ];

    for (const vp of viewports) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await ctx.newPage();
      page.on("pageerror", err => errors.push(`[${vp.name}] pageerror: ${err.message}`));
      page.on("console", msg => {
        if (msg.type() === "error") errors.push(`[${vp.name}] console.error: ${msg.text()}`);
      });

      await page.goto(url, { waitUntil: "networkidle" });
      await page.waitForTimeout(900);

      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
        globeTicks: Number(document.body.dataset.globeTicks || 0),
        globeMarkers: Number(document.body.dataset.globeMarkers || 0),
        theme: document.documentElement.dataset.theme
      }));

      if (overflow.scrollW > overflow.clientW + 1) {
        throw new Error(`[${vp.name}] Horizontal overflow: scrollWidth=${overflow.scrollW} > clientWidth=${overflow.clientW}`);
      }
      if (overflow.globeTicks < 1) {
        throw new Error(`[${vp.name}] 3D Globe failed to tick (globeTicks=${overflow.globeTicks})`);
      }

      await page.screenshot({ path: join(OUT_DIR, `home-${vp.name}.png`) });
      report.push({ viewport: vp.name, ...overflow });

      if (vp.name === "desktop-1440") {
        // 1. Light/Dark theme toggle
        await page.getByTestId("theme-toggle").click();
        await page.waitForTimeout(250);
        const lightTheme = await page.evaluate(() => document.documentElement.dataset.theme);
        if (lightTheme !== "light") throw new Error("Theme toggle did not switch to light");
        await page.screenshot({ path: join(OUT_DIR, "home-light-1440.png") });
        await page.getByTestId("theme-toggle").click();

        // 2. Bilingual toggle
        await page.getByTestId("lang-toggle").click();
        await page.waitForTimeout(150);
        const enLang = await page.evaluate(() => document.documentElement.lang);
        if (enLang !== "en") throw new Error(`Expected lang=en, got ${enLang}`);
        await page.getByTestId("lang-toggle").click();

        // 3. Optics panel & Fullscreen Globe
        await page.getByTestId("globe-optics-btn").click();
        await page.waitForTimeout(250);
        if (!(await page.getByTestId("globe-optics-panel").isVisible())) {
          throw new Error("Optics panel did not open");
        }
        await page.getByTestId("globe-fullscreen-btn").click();
        await page.waitForTimeout(450);
        const isFs = await page.getByTestId("globe-stage").getAttribute("data-fullscreen");
        if (isFs !== "true") throw new Error("Globe fullscreen did not activate");
        await page.screenshot({ path: join(OUT_DIR, "globe-fullscreen-1440.png") });
        await page.keyboard.press("Escape");
        await page.waitForTimeout(250);

        // 4. Cmd+K Command Palette
        await page.getByTestId("cmd-trigger").click();
        await page.waitForTimeout(250);
        if (!(await page.getByTestId("cmd-palette").isVisible())) {
          throw new Error("Command palette did not open");
        }
        await page.screenshot({ path: join(OUT_DIR, "cmd-palette-1440.png") });
        await page.keyboard.press("Escape");

        // 5. Works gallery (14 cards) -> 3D Star Map -> Work Detail Drawer
        await page.goto(`${url}/works`, { waitUntil: "networkidle" });
        await page.waitForTimeout(350);
        const cardsCount = await page.locator('[data-testid="works-card-grid"] .work-card').count();
        if (cardsCount !== 14) throw new Error(`Expected 14 work cards, got ${cardsCount}`);
        await page.screenshot({ path: join(OUT_DIR, "works-cards-1440.png") });

        await page.getByTestId("works-view-starmap").click();
        await page.waitForTimeout(700);
        if (!(await page.getByTestId("starmap-stage").isVisible())) {
          throw new Error("3D Star Map stage not visible");
        }
        await page.screenshot({ path: join(OUT_DIR, "works-starmap-1440.png") });

        const starLabelCount = await page.locator(".work-star-label").count();
        if (starLabelCount !== 14) throw new Error(`Expected 14 star labels, got ${starLabelCount}`);
        // 3D orbiting star labels move every RAF frame; dispatch click on the first visible label
        await page.evaluate(() => {
          const labels = Array.from(document.querySelectorAll(".work-star-label"));
          const visible = labels.find(el => Number(getComputedStyle(el).opacity) > 0.2) || labels[0];
          visible?.click();
        });
        await page.waitForTimeout(300);
        if (!(await page.getByTestId("work-drawer").isVisible())) {
          throw new Error("Work detail drawer did not open");
        }
        await page.screenshot({ path: join(OUT_DIR, "work-drawer-1440.png") });
      }

      if (vp.name === "mobile-390") {
        // Also verify Works page on mobile 390px has zero horizontal overflow
        await page.goto(`${url}/works`, { waitUntil: "networkidle" });
        await page.waitForTimeout(350);
        const mobWorks = await page.evaluate(() => ({
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth
        }));
        if (mobWorks.scrollW > mobWorks.clientW + 1) {
          throw new Error(`[mobile-390 /works] Horizontal overflow: ${mobWorks.scrollW} > ${mobWorks.clientW}`);
        }
        await page.screenshot({ path: join(OUT_DIR, "works-mobile-390.png") });
      }

      await ctx.close();
    }

    if (errors.length) {
      throw new Error(`Browser errors detected:\n${errors.join("\n")}`);
    }
    console.log("PASS: HongMaple v8 Stage 1 multi-viewport smoke verified!", JSON.stringify(report, null, 2));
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
