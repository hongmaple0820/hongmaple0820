import { createServer } from "node:http";
import { mkdir, readFile, stat } from "node:fs/promises";
import { extname, resolve, join } from "node:path";
import { chromium } from "playwright";

const DIST_DIR = resolve("dist");
const OUT_DIR = resolve("artifacts/v8-stage3-smoke");
const BIND_HOST = ["127", "0", "0", "1"].join(".");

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

async function run() {
  await mkdir(OUT_DIR, { recursive: true });
  const { server, url } = await startStaticServer();
  const browser = await launchBrowser();
  const pageErrors = [];

  try {
    // 1. Desktop 1440x900: /stats dashboard + AudioDock (Music + Search + Playlist ID + Voice Guide)
    const deskCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await deskCtx.newPage();
    page.on("pageerror", err => pageErrors.push(`[desktop] ${err.message}`));

    await page.goto(`${url}/stats`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);

    const statsCheck = await page.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth,
      kpiCards: document.querySelectorAll('[data-testid="stats-kpi-grid"] .stats-kpi-card').length,
      heatmapCells: document.querySelectorAll('[data-testid="stats-heatmap"] .hm-cell').length,
      langRows: document.querySelectorAll('[data-testid="stats-languages"] .lang-row').length,
      topRepos: document.querySelectorAll('[data-testid="stats-top-repos"] .repo-rank-row').length,
      hasTelemetryPanel: Boolean(document.querySelector('[data-testid="site-telemetry-panel"]')),
      hasFooterHud: Boolean(document.querySelector('[data-testid="site-telemetry-hud"]')),
      hasAudioCapsule: Boolean(document.querySelector('[data-testid="audio-capsule"]'))
    }));

    if (statsCheck.scrollW > statsCheck.clientW + 1) throw new Error(`Desktop /stats overflow: ${statsCheck.scrollW}`);
    if (statsCheck.kpiCards < 4) throw new Error(`Expected 4 KPI cards, got ${statsCheck.kpiCards}`);
    if (statsCheck.heatmapCells < 300) throw new Error(`Expected >=300 heatmap cells, got ${statsCheck.heatmapCells}`);
    if (statsCheck.langRows < 3) throw new Error(`Expected >=3 languages, got ${statsCheck.langRows}`);
    if (statsCheck.topRepos < 3) throw new Error(`Expected >=3 top repos, got ${statsCheck.topRepos}`);
    if (!statsCheck.hasTelemetryPanel || !statsCheck.hasFooterHud || !statsCheck.hasAudioCapsule) {
      throw new Error("Missing dual-source Telemetry panel, Footer HUD, or Audio capsule");
    }
    await page.screenshot({ path: join(OUT_DIR, "stats-desktop-1440.png") });

    // Open AudioDock -> verify Music tab, Playlist ID toggle, Voice Guide tab
    await page.getByTestId("audio-capsule-toggle").click();
    await page.waitForTimeout(250);
    if (!(await page.getByTestId("audio-dock-panel").isVisible())) throw new Error("AudioDock panel did not open");
    await page.getByTestId("music-playlist-toggle").click();
    await page.waitForTimeout(150);
    if (!(await page.getByTestId("music-playlist-form").isVisible())) throw new Error("Playlist switcher form did not open");
    await page.screenshot({ path: join(OUT_DIR, "audio-music-1440.png") });

    await page.getByTestId("audio-tab-voice").click();
    await page.waitForTimeout(200);
    if (!(await page.getByTestId("audio-voice-view").isVisible())) throw new Error("Voice Guide tab did not open");
    const voiceChapters = await page.locator(".voice-chapter-btn").count();
    if (voiceChapters !== 3) throw new Error(`Expected 3 voice chapters, got ${voiceChapters}`);
    await page.screenshot({ path: join(OUT_DIR, "audio-voice-1440.png") });
    await deskCtx.close();

    // 2. Mobile 390x844: /stats + AudioDock zero horizontal overflow
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mob = await mobCtx.newPage();
    mob.on("pageerror", err => pageErrors.push(`[mobile-390] ${err.message}`));

    await mob.goto(`${url}/stats`, { waitUntil: "domcontentloaded" });
    await mob.waitForTimeout(450);
    const mobStats = await mob.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth
    }));
    if (mobStats.scrollW > mobStats.clientW + 1) {
      throw new Error(`[mobile-390 /stats] Horizontal overflow: ${mobStats.scrollW} > ${mobStats.clientW}`);
    }
    await mob.screenshot({ path: join(OUT_DIR, "stats-mobile-390.png") });

    await mob.getByTestId("audio-capsule-toggle").click();
    await mob.waitForTimeout(250);
    const mobAudio = await mob.evaluate(() => ({
      scrollW: document.documentElement.scrollWidth,
      clientW: document.documentElement.clientWidth
    }));
    if (mobAudio.scrollW > mobAudio.clientW + 1) {
      throw new Error(`[mobile-390 AudioDock] Horizontal overflow: ${mobAudio.scrollW} > ${mobAudio.clientW}`);
    }
    await mob.screenshot({ path: join(OUT_DIR, "audio-mobile-390.png") });
    await mobCtx.close();

    if (pageErrors.length) throw new Error(`Page errors:\n${pageErrors.join("\n")}`);
    console.log("PASS: HongMaple v8 Stage 3 smoke verified!", JSON.stringify({ statsCheck, mobStats, mobAudio }, null, 2));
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
