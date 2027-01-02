import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile, mkdir } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const root = resolve("experience");
const out = resolve("artifacts/experience-smoke");
const themes = ["maple", "globe", "newyear", "christmas", "spring", "lantern", "mayday", "dragonboat", "midautumn", "national", "works"];
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg"
};

const host = "127.0.0.1";
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, `http://${host}`).pathname;
    const file = resolve(root, "." + (pathname === "/" ? "/index.html" : pathname));
    if (file !== root && !file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    const body = await readFile(file);
    const ct = mime[extname(file)] || "application/octet-stream";
    const range = req.headers.range;
    if (range && range.startsWith("bytes=")) {
      const [a, b] = range.replace("bytes=", "").split("-");
      const start = Number(a) || 0;
      const end = b ? Math.min(Number(b), body.length - 1) : body.length - 1;
      const chunk = body.subarray(start, end + 1);
      res.writeHead(206, {
        "content-type": ct,
        "content-range": `bytes ${start}-${end}/${body.length}`,
        "accept-ranges": "bytes",
        "content-length": chunk.length,
        "cache-control": "no-store",
        "connection": "close"
      });
      res.end(chunk);
      return;
    }
    res.writeHead(200, {
      "content-type": ct,
      "accept-ranges": "bytes",
      "content-length": body.length,
      "cache-control": "no-store",
      "connection": "close"
    });
    res.end(body);
  } catch { res.writeHead(404, { "connection": "close" }).end("Not found"); }
});

await mkdir(out, { recursive: true });
const requestedPort = Number(process.env.SMOKE_PORT || 0);
await new Promise(ok => server.listen(requestedPort, host, ok));
const port = server.address().port;
const baseUrl = ["http://", host, ":", port].join("");

// Use hardware GPU locally for fast 60fps WebGL; fall back to SwiftShader in CI or when PW_SWIFTSHADER=1
const useSwiftShader = process.env.PW_SWIFTSHADER === "1" || (process.env.CI === "true" && process.env.PW_GPU !== "1");
const gpuArgs = useSwiftShader
  ? ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--use-angle=swiftshader", "--autoplay-policy=no-user-gesture-required"]
  : ["--enable-webgl", "--ignore-gpu-blocklist", "--use-gl=angle", "--autoplay-policy=no-user-gesture-required"];

const launchOptions = { headless: process.env.PW_HEADED === "1" ? false : true, args: gpuArgs };
if (process.env.PW_CHANNEL) launchOptions.channel = process.env.PW_CHANNEL;
const browser = await chromium.launch(launchOptions);
const failures = [];
const t0 = Date.now();

function injectSpeechStub() {
  const voices = [
    { name: "Microsoft Xiaoxiao Online (Natural) - Chinese (Simplified)", lang: "zh-CN", localService: false },
    { name: "Microsoft Huihui - Chinese (Simplified, PRC)", lang: "zh-CN", localService: true },
    { name: "Mock English", lang: "en-US", localService: true }
  ];
  let timer = 0, current = null;
  const synth = {
    speaking: false, pending: false, paused: false,
    getVoices: () => voices,
    addEventListener() {}, removeEventListener() {},
    cancel() { if (timer) { clearTimeout(timer); timer = 0; } current = null; synth.speaking = false; },
    pause() {}, resume() {},
    speak(u) {
      current = u; synth.speaking = true;
      timer = setTimeout(() => {
        if (current !== u) return;
        u.onstart?.();
        timer = setTimeout(() => {
          if (current !== u) return;
          current = null; synth.speaking = false;
          u.onend?.();
        }, 480);
      }, 20);
    }
  };
  Object.defineProperty(window, "speechSynthesis", { value: synth, configurable: true });
  window.SpeechSynthesisUtterance = function (text) { this.text = text; this.lang = ""; this.rate = 1; this.pitch = 1; this.volume = 1; };
}

async function waitThemeReady(page, vpName, theme) {
  try {
    await page.waitForFunction(() => document.body.dataset.sceneReady === "true" || document.body.dataset.sceneReady === "fallback", null, { timeout: 12000 });
    await page.waitForFunction(() => document.querySelector("#boot").hidden === true, null, { timeout: 8000 });
    if (theme === "newyear") {
      await page.waitForFunction(() => Number(document.body.dataset.fireworkBursts || 0) > 0, null, { timeout: 6000 });
      await page.waitForTimeout(220);
    } else if (theme === "globe") {
      await page.waitForFunction(() => Number(document.body.dataset.globeTicks || 0) > 2 && Number(document.body.dataset.globeMarkers || 0) === 7, null, { timeout: 8000 });
    } else if (theme === "dragonboat") {
      await page.waitForFunction(() => Number(document.body.dataset.waterTicks || 0) > 2, null, { timeout: 8000 });
    } else if (theme === "national") {
      await page.waitForFunction(() => Number(document.body.dataset.flagTicks || 0) > 2, null, { timeout: 8000 });
    } else if (theme === "maple") {
      await page.waitForFunction(() => Number(document.body.dataset.mapleLeafTicks || 0) > 2, null, { timeout: 8000 });
    } else if (theme === "mayday") {
      await page.waitForFunction(() => Number(document.body.dataset.gearTicks || 0) > 2, null, { timeout: 8000 });
    }
  } catch (err) {
    const diag = await page.evaluate(() => ({
      theme: document.body.dataset.theme,
      ready: document.body.dataset.sceneReady,
      bootHidden: document.querySelector("#boot")?.hidden,
      bootClass: document.querySelector("#boot")?.className,
      drawCalls: document.body.dataset.drawCalls,
      waterTicks: document.body.dataset.waterTicks,
      flagTicks: document.body.dataset.flagTicks,
      gearTicks: document.body.dataset.gearTicks,
      globeTicks: document.body.dataset.globeTicks
    })).catch(() => ({}));
    throw new Error(`${vpName}/${theme} waitThemeReady failed (${err.message}): ${JSON.stringify(diag)}`);
  }
}

try {
  for (const vp of [{ name: "desktop", width: 1440, height: 900 }, { name: "tablet", width: 768, height: 1024 }, { name: "mobile", width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
    if (vp.name === "desktop") await page.addInitScript(injectSpeechStub);
    const requests = [];
    page.setDefaultTimeout(20000);
    page.on("pageerror", err => failures.push(`${vp.name}/${page.__theme} pageerror: ${err.stack || err.message}`));
    page.on("console", msg => { if (msg.type() === "error") failures.push(`${vp.name}/${page.__theme} console: ${msg.text()}`); });
    page.on("request", req => requests.push(req.url()));

    const vpThemes = vp.name === "tablet" ? ["globe", "newyear", "works"] : themes;
    for (const theme of vpThemes) {
      page.__theme = theme;
      await page.goto(`${baseUrl}/?theme=${theme}`, { waitUntil: "domcontentloaded", timeout: 25000 });
      await waitThemeReady(page, vp.name, theme);
      const state = await page.evaluate(() => ({
        theme: document.body.dataset.theme,
        ready: document.body.dataset.sceneReady,
        drawCalls: Number(document.body.dataset.drawCalls || 0),
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        countValue: document.querySelector("#count-value")?.textContent || "",
        countLabel: document.querySelector("#count-label")?.textContent || "",
        lang: document.documentElement.lang,
        langBtn: document.querySelector("#lang-toggle")?.textContent.trim() || ""
      }));
      if (state.ready !== "true" || state.drawCalls < 1) throw new Error(`${vp.name}/${theme} failed to draw: ${JSON.stringify(state)}`);
      if (state.overflow) throw new Error(`${vp.name}/${theme} horizontal overflow`);
      if (theme === "newyear" && state.countValue.includes("365")) throw new Error(`newyear showed wrong 365 countdown: ${JSON.stringify(state)}`);
      await page.screenshot({ path: resolve(out, `${vp.name}-${theme}.png`), animations: "disabled" });

      if (vp.name === "desktop" && theme === "globe") {
        // 1. Capture initial visible flagship labels & verify drag-through directly on top of a city label
        const initialLabels = await page.evaluate(() => [...document.querySelectorAll(".globe-city-label")]
          .filter(x => getComputedStyle(x).pointerEvents !== "none" && Number(getComputedStyle(x).opacity) > 0.2)
          .map(x => ({ id: x.dataset.workId || "", text: x.textContent?.trim() || "", rect: x.getBoundingClientRect().toJSON() })));
        if (!initialLabels.length) throw new Error("no front-facing globe city label visible on initial load");
        const dragTarget = initialLabels[Math.min(4, initialLabels.length - 1)].rect;
        const sx = dragTarget.left + dragTarget.width / 2, sy = dragTarget.top + dragTarget.height / 2;
        const before = await page.evaluate(() => Number(document.body.dataset.camYaw));
        await page.mouse.move(sx, sy); await page.mouse.down(); await page.mouse.move(sx + 250, sy + 28, { steps: 8 }); await page.mouse.up();
        await page.waitForTimeout(240);
        const after = await page.evaluate(() => Number(document.body.dataset.camYaw));
        const openedOnDrag = await page.evaluate(() => !document.querySelector("#work-card-backdrop").hidden);
        if (Math.abs(after - before) < 0.45) throw new Error(`globe label drag-through failed: before=${before} after=${after}`);
        if (openedOnDrag) throw new Error("dragging on globe city label erroneously opened work card");

        // 2. Reset view, verify right-click on city label does NOT open card, then left-click opens card
        await page.locator("#reset-view").click();
        await page.waitForTimeout(420);
        const getVisibleCityLabel = () => page.evaluate(() => {
          const el = [...document.querySelectorAll(".globe-city-label")].find(x => getComputedStyle(x).pointerEvents !== "none" && Number(getComputedStyle(x).opacity) > 0.2);
          return el ? { id: el.dataset.workId || "", rect: el.getBoundingClientRect().toJSON() } : null;
        });
        const tapLbl = await getVisibleCityLabel();
        if (!tapLbl) throw new Error("no visible city label after reset");
        await page.mouse.click(tapLbl.rect.left + tapLbl.rect.width / 2, tapLbl.rect.top + tapLbl.rect.height / 2, { button: "right" });
        await page.waitForTimeout(160);
        const cardOpenOnRight = await page.evaluate(() => !document.querySelector("#work-card-backdrop").hidden);
        if (cardOpenOnRight) throw new Error("right-clicking globe city label erroneously opened work card");
        const tapLblFresh = await getVisibleCityLabel();
        if (!tapLblFresh) throw new Error("no visible city label before left-click");
        await page.mouse.click(tapLblFresh.rect.left + tapLblFresh.rect.width / 2, tapLblFresh.rect.top + tapLblFresh.rect.height / 2);
        await page.waitForTimeout(240);
        const cardOpen = await page.evaluate(() => !document.querySelector("#work-card-backdrop").hidden);
        if (!cardOpen) throw new Error(`clicking globe city label (${tapLblFresh.id}) did not open work card`);
        await page.keyboard.press("Escape"); await page.waitForTimeout(160);

        // 2b. Real mouse surface probe click, double-click zoom, wheel 12x+ zoom & right-drag horizon tilt
        await page.locator("#reset-view").click();
        await page.waitForFunction(() => window.__hm.state().globeZoom < 1.05, null, { timeout: 4000 });
        await page.waitForTimeout(160);
        const surfSpot = await page.evaluate(() => {
          const rects = [...document.querySelectorAll(".globe-city-label, .globe-minor-city")].map(el => el.getBoundingClientRect());
          const beacons = window.__hm.state().globeMarkers.map(id => window.__hm.project(id)).filter(Boolean);
          const gc = window.__hm.project("globe") || { x: innerWidth * 0.62, y: innerHeight * 0.52 };
          const candidates = [
            [0, 105], [-110, 40], [110, 40], [-95, 95], [95, 95],
            [-115, -20], [115, -20], [-80, -90], [80, -90], [0, -105]
          ];
          for (const [ox, oy] of candidates) {
            const x = gc.x + ox, y = gc.y + oy;
            if (x < 420 || x > innerWidth - 120 || y < 110 || y > innerHeight - 190) continue;
            const hitsLabel = rects.some(r => x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12);
            const hitsBeacon = beacons.some(b => Math.hypot(b.x - x, b.y - y) < 88);
            const topEl = document.elementFromPoint(x, y);
            if (!hitsLabel && !hitsBeacon && topEl?.id === "world") return { x, y };
          }
          return { x: gc.x, y: gc.y + 100 };
        });
        await page.mouse.click(surfSpot.x, surfSpot.y);
        await page.waitForTimeout(240);
        const probeAfterClick = await page.evaluate(() => ({
          open: !document.querySelector("#globe-probe").hidden,
          coords: document.querySelector("#globe-probe-coords")?.textContent || "",
          dataset: document.body.dataset.globeProbe || "",
          cardOpen: !document.querySelector("#work-card-backdrop").hidden,
          pokes: document.body.dataset.userPokes || "0",
          pings: document.body.dataset.globePings || "0",
          picks: document.body.dataset.globePicks || "0"
        }));
        if (!probeAfterClick.open || !probeAfterClick.dataset) {
          throw new Error(`surface click probe failed at ${JSON.stringify(surfSpot)}: ${JSON.stringify(probeAfterClick)}`);
        }
        await page.locator("#globe-probe-close").click();
        await page.waitForTimeout(120);

        // Double-click surface zooms in and re-opens probe
        await page.mouse.dblclick(surfSpot.x, surfSpot.y);
        await page.waitForTimeout(420);
        const afterDblClick = await page.evaluate(() => ({
          zoom: window.__hm.state().globeZoom,
          probeOpen: !document.querySelector("#globe-probe").hidden,
          cardOpen: !document.querySelector("#work-card-backdrop").hidden,
          pokes: document.body.dataset.userPokes || "0",
          pings: document.body.dataset.globePings || "0"
        }));
        if (afterDblClick.zoom < 1.8 || !afterDblClick.probeOpen) {
          throw new Error(`double-click globe zoom failed at ${JSON.stringify(surfSpot)}: ${JSON.stringify(afterDblClick)}`);
        }

        // Real mouse wheel deep zoom >= 12x without clipping into sphere
        await page.mouse.move(surfSpot.x, surfSpot.y);
        for (let i = 0; i < 10; i++) {
          await page.mouse.wheel(0, -140);
          await page.waitForTimeout(25);
        }
        await page.waitForTimeout(450);
        const afterWheel = await page.evaluate(() => ({
          zoom: window.__hm.state().globeZoom,
          surfaceAlt: window.__hm.state().globeSurfaceAlt
        }));
        if (afterWheel.zoom < 12.0 || afterWheel.surfaceAlt <= 0.2) {
          throw new Error(`wheel 12x zoom failed: ${JSON.stringify(afterWheel)}`);
        }

        // Real right-button drag activates horizon tilt and syncs #globe-tilt-btn
        await page.mouse.move(surfSpot.x, surfSpot.y);
        await page.mouse.down({ button: "right" });
        await page.mouse.move(surfSpot.x + 18, surfSpot.y - 110, { steps: 6 });
        await page.mouse.up({ button: "right" });
        await page.waitForTimeout(320);
        const afterRightDrag = await page.evaluate(() => ({
          tilt: window.__hm.state().globeTilt,
          surfaceAlt: window.__hm.state().globeSurfaceAlt,
          tiltPressed: document.querySelector("#globe-tilt-btn")?.getAttribute("aria-pressed"),
          cardOpen: !document.querySelector("#work-card-backdrop").hidden
        }));
        if (afterRightDrag.tilt < 0.15 || afterRightDrag.surfaceAlt <= 0.2 || afterRightDrag.tiltPressed !== "true" || afterRightDrag.cardOpen) {
          throw new Error(`right-drag horizon tilt failed: ${JSON.stringify(afterRightDrag)}`);
        }

        // 3. Layer switching: hdtopo (山川地貌) + wind + deep city zoom up to 10x+ + horizon tilt + probe + tour
        await page.locator("#reset-view").click();
        await page.waitForTimeout(220);
        await page.locator("#layer-hdtopo").click();
        await page.waitForTimeout(160);
        const topoLayer = await page.evaluate(() => window.__hm.state().globeLayer);
        if (topoLayer !== "hdtopo") throw new Error("globe hdtopo layer did not activate");
        await page.evaluate(() => { window.__hm.flyTo(33.5, 106.0, 3.6, 0.18); });
        await page.waitForTimeout(550);
        await page.screenshot({ path: resolve(out, "desktop-globe-hdtopo.png"), animations: "disabled" });

        // Test extreme city-level zoom via wheel + HUD button up to ~10x over Beijing/North China
        await page.evaluate(() => { window.__hm.flyTo(31.23, 121.47, 9.6, 0.36); window.__hm.probe(31.23, 121.47); });
        await page.waitForTimeout(650);
        await page.locator("#globe-zoom-in").click();
        await page.waitForTimeout(320);
        const deepState = await page.evaluate(() => ({
          zoom: window.__hm.state().globeZoom,
          tilt: window.__hm.state().globeTilt,
          surfaceAlt: window.__hm.state().globeSurfaceAlt,
          deepClass: document.body.classList.contains("globe-deep-zoom"),
          probeOpen: !document.querySelector("#globe-probe").hidden,
          probePlace: document.querySelector("#globe-probe-place")?.textContent || "",
          visibleMinorCities: [...document.querySelectorAll(".globe-minor-city")].filter(el => Number(getComputedStyle(el).opacity) > 0.2).length
        }));
        if (deepState.zoom < 7.5 || deepState.surfaceAlt <= 0.2 || !deepState.deepClass || !deepState.probeOpen || deepState.visibleMinorCities < 1) {
          throw new Error(`globe deep city zoom / LOD / probe / anti-clip failed: ${JSON.stringify(deepState)}`);
        }
        await page.screenshot({ path: resolve(out, "desktop-globe-city-zoom.png"), animations: "disabled" });

        // Test solar timelapse, fly tour + interruption HUD sync, wind layer and reset
        await page.locator("#globe-solar-btn").click();
        await page.locator("#globe-tour-btn").click();
        await page.waitForTimeout(180);
        const hudState = await page.evaluate(() => ({
          solar: window.__hm.state().globeSolar,
          tour: window.__hm.state().globeTour,
          tourPressed: document.querySelector("#globe-tour-btn")?.getAttribute("aria-pressed")
        }));
        if (!hudState.solar || !hudState.tour || hudState.tourPressed !== "true") throw new Error(`globe solar/tour toggle failed: ${JSON.stringify(hudState)}`);
        await page.mouse.move(surfSpot.x, surfSpot.y);
        await page.mouse.wheel(0, -100);
        await page.waitForTimeout(180);
        const afterTourInterrupt = await page.evaluate(() => ({
          tour: window.__hm.state().globeTour,
          tourPressed: document.querySelector("#globe-tour-btn")?.getAttribute("aria-pressed")
        }));
        if (afterTourInterrupt.tour || afterTourInterrupt.tourPressed !== "false") {
          throw new Error(`globe tour HUD sync after wheel interrupt failed: ${JSON.stringify(afterTourInterrupt)}`);
        }
        await page.locator("#layer-wind").click();
        await page.waitForTimeout(150);
        const windLayer = await page.evaluate(() => window.__hm.state().globeLayer);
        if (windLayer !== "wind") throw new Error("globe wind layer did not activate");
        await page.locator("#reset-view").click();
        await page.locator("#layer-daynight").click();
        console.log(`globe smoke ok: ${initialLabels.length} labels, tapped=${tapLbl.id}, label-drag yaw ${before} -> ${after}, wheelZoom=${afterWheel.zoom.toFixed(1)}x, rightTilt=${afterRightDrag.tilt.toFixed(2)}, cityZoom=${deepState.zoom.toFixed(1)}x, minorCities=${deepState.visibleMinorCities}, probe=${deepState.probePlace}`);
      }

      if (vp.name === "desktop" && theme === "works") {
        const starInfo = await page.evaluate(() => {
          const pts = window.__hm.state().works.map(id => window.__hm.project(id)).filter(Boolean);
          const ys = pts.map(p => p.y);
          return {
            count: pts.length,
            labels: document.querySelectorAll(".work-star-label").length,
            ySpread: ys.length ? +(Math.max(...ys) - Math.min(...ys)).toFixed(1) : 0
          };
        });
        if (starInfo.count !== 14 || starInfo.labels !== 14) throw new Error(`expected 14 stars & labels, got ${JSON.stringify(starInfo)}`);
        if (starInfo.ySpread < 180) throw new Error(`works 3D vertical spread too flat: ${JSON.stringify(starInfo)}`);

        const before = await page.evaluate(() => Number(document.body.dataset.camYaw));
        await page.mouse.move(260, 400); await page.mouse.down(); await page.mouse.move(540, 420, { steps: 8 }); await page.mouse.up();
        await page.waitForTimeout(240);
        const after = await page.evaluate(() => Number(document.body.dataset.camYaw));
        if (Math.abs(after - before) < 0.45) throw new Error(`works star map failed to drag freely over hero area: before=${before} after=${after}`);
        console.log(`works smoke ok: 14 stars, ySpread=${starInfo.ySpread}px, yaw ${before} -> ${after}`);
      }

      if (vp.name === "desktop" && theme === "newyear") {
        const beforeBursts = await page.evaluate(() => Number(document.body.dataset.fireworkBursts || 0));
        await page.locator("#finale-button").click();
        await page.waitForTimeout(700);
        const afterBursts = await page.evaluate(() => Number(document.body.dataset.fireworkBursts || 0));
        if (afterBursts < beforeBursts + 2) throw new Error(`grand finale did not fire salvo: ${beforeBursts} -> ${afterBursts}`);
        await page.screenshot({ path: resolve(out, "desktop-newyear-finale.png"), animations: "disabled" });
      }
    }

    if (vp.name === "desktop") {
      // Deep link ?theme=globe&voice=all&lang=zh must open panel & play with rate/prev/next/ducking
      await page.goto(`${baseUrl}/?theme=globe&voice=all&lang=zh`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(() => document.body.dataset.voiceState === "playing", null, { timeout: 8000 });
      await page.locator('[data-voice-rate="1.15"]').click();
      await page.waitForTimeout(140);
      const vs = await page.evaluate(() => ({
        panelOpen: !document.querySelector("#voice-panel").hidden,
        voice: window.__hm.voice(),
        sound: window.__hm.sound()
      }));
      if (!vs.panelOpen || vs.voice.rate !== 1.15 || !vs.sound.ducked) {
        throw new Error(`voice deep link / controls failed: ${JSON.stringify(vs)}`);
      }
      await page.screenshot({ path: resolve(out, "desktop-voice-panel.png"), animations: "disabled" });
      await page.locator("#voice-next").click();
      await page.waitForTimeout(140);
      await page.locator("#voice-stop").click();
      await page.waitForFunction(() => document.body.dataset.voiceState === "idle", null, { timeout: 5000 });
      console.log(`voice smoke ok: engine=${vs.voice.engine}, voice=${vs.voice.voice}, rate=${vs.voice.rate}`);
    }

    if (!requests.some(u => u.includes("/vendor/three.module.min.js"))) throw new Error(`${vp.name} never loaded local Three.js`);
    if (requests.some(u => /cdn\.jsdelivr|unpkg\.com|cdnjs|fonts\.googleapis/.test(u))) throw new Error(`${vp.name} leaked external CDN request`);
    await page.close();
  }
} finally {
  await browser.close();
  server.closeAllConnections?.();
  await new Promise(ok => server.close(ok));
}

if (failures.length) throw new Error(failures.join("\n"));
console.log(JSON.stringify({
  status: "passed",
  mode: useSwiftShader ? "swiftshader" : "hardware-gpu",
  elapsedMs: Date.now() - t0,
  themes: themes.length,
  viewports: ["desktop", "tablet", "mobile"],
  output: "artifacts/experience-smoke"
}, null, 2));
