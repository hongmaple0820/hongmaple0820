import test from "node:test";
import assert from "node:assert/strict";
import {
  TELEMETRY_API,
  TELEMETRY_CACHE_KEY,
  TELEMETRY_HIT_KEY,
  TELEMETRY_SITE,
  buildWorkerTelemetryUrl,
  formatOnlineDisplay,
  formatTodayUvDisplay,
  getTelemetryAccessMode,
  hasLandedVercountText,
  isLocalPreviewHost,
  isNativeAppShell,
  isSharedMirrorHost,
  parseWorkerSnapshot,
  resolveWorkerTelemetry,
  shouldCountVisit
} from "../src/engines/dual-telemetry.mjs";

const BLOG_HOST = ["blog", "hongmaple", "top"].join(".");
const STATS_ORIGIN = ["https://", "stats", ".", "hongmaple", ".", "top"].join("");

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v))
  };
}

test("Dual telemetry enforces 4 anti-pollution gates and native app shell read-only mode", () => {
  assert.equal(isNativeAppShell({ protocol: "file:", hostname: "" }), true);
  assert.equal(isNativeAppShell({ protocol: "tauri:", hostname: "localhost" }), true);
  assert.equal(isNativeAppShell({ protocol: "https:", hostname: "tauri.localhost" }), true);
  assert.equal(isNativeAppShell({ protocol: "capacitor:", hostname: "localhost" }), true);
  assert.equal(isNativeAppShell({ protocol: "https:", hostname: BLOG_HOST, nativeShell: false }), false);

  assert.equal(isLocalPreviewHost("http:", "localhost"), true);
  assert.equal(isLocalPreviewHost("http:", "127.0.0.1"), true);
  assert.equal(isLocalPreviewHost("http:", "192.168.1.12"), true);
  assert.equal(isLocalPreviewHost("https:", BLOG_HOST), false);

  assert.equal(isSharedMirrorHost("hongmaple0820.github.io"), true);
  assert.equal(isSharedMirrorHost("demo.pages.dev"), true);
  assert.equal(isSharedMirrorHost(BLOG_HOST), false);

  const pubEnv = {
    protocol: "https:",
    hostname: BLOG_HOST,
    webdriver: false,
    userAgent: "Mozilla/5.0 Chrome/131.0",
    prerendering: false,
    nativeShell: false
  };
  assert.equal(shouldCountVisit(pubEnv), true);
  assert.equal(getTelemetryAccessMode(pubEnv), "read-write");

  assert.equal(getTelemetryAccessMode({ ...pubEnv, hostname: "localhost" }), "read-only");
  assert.equal(getTelemetryAccessMode({ ...pubEnv, webdriver: true }), "read-only");
  assert.equal(getTelemetryAccessMode({ ...pubEnv, userAgent: "Mozilla/5.0 HeadlessChrome/131" }), "read-only");
  assert.equal(getTelemetryAccessMode({ ...pubEnv, prerendering: true }), "read-only");
  assert.equal(getTelemetryAccessMode({ ...pubEnv, protocol: "tauri:" }), "read-only");
});

test("Worker snapshot parser isolates site, strips worker PV/UV and formats neutral fallbacks", () => {
  assert.equal(TELEMETRY_API, STATS_ORIGIN);
  assert.equal(TELEMETRY_SITE, "blog");
  assert.equal(buildWorkerTelemetryUrl("stats"), `${STATS_ORIGIN}/api/stats?site=blog`);

  const snap = parseWorkerSnapshot(
    { ok: true, site: "blog", pv: 999, uv: 888, online: 12, todayUv: 45, onlineCapped: false, heartbeat: 60 },
    "blog"
  );
  assert.deepEqual(snap, {
    site: "blog",
    online: 12,
    todayUv: 45,
    onlineCapped: false,
    heartbeat: 60
  });
  assert.equal("pv" in snap, false, "must not expose worker pv to HUD");
  assert.equal(parseWorkerSnapshot({ ok: true, site: "scale-os", online: 3, todayUv: 5 }, "blog"), null);

  assert.equal(formatOnlineDisplay(12, false), "12");
  assert.equal(formatOnlineDisplay(1200, true), "1000+");
  assert.equal(formatOnlineDisplay(null, false), "—");
  assert.equal(formatTodayUvDisplay(45), "45");
  assert.equal(formatTodayUvDisplay(undefined), "—");

  assert.equal(hasLandedVercountText("—"), false);
  assert.equal(hasLandedVercountText("..."), false);
  assert.equal(hasLandedVercountText("1,248"), true);
});

test("resolveWorkerTelemetry uses read-only GET locally, session-deduped POST publicly, and caches 60s", async () => {
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push({ url, method: init.method });
    return {
      ok: true,
      json: async () => ({ ok: true, site: "blog", online: 3, todayUv: 18, onlineCapped: false, heartbeat: 60 })
    };
  };

  const localRes = await resolveWorkerTelemetry({
    env: { protocol: "http:", hostname: "localhost", webdriver: false, prerendering: false, nativeShell: false },
    sessionStorage: makeMemoryStorage(),
    localStorage: makeMemoryStorage(),
    fetchImpl: fakeFetch,
    now: 1_000_000
  });
  assert.equal(localRes.status, "ready");
  assert.equal(localRes.accessMode, "read-only");
  assert.equal(localRes.usedHit, false);
  assert.equal(calls[0].method, "GET");
  assert.match(calls[0].url, /\/api\/stats\?site=blog$/);

  calls.length = 0;
  const pubSession = makeMemoryStorage();
  const pubLocal = makeMemoryStorage();
  const pubEnv = {
    protocol: "https:",
    hostname: BLOG_HOST,
    webdriver: false,
    userAgent: "Mozilla/5.0 Chrome/131.0",
    prerendering: false,
    nativeShell: false
  };
  const first = await resolveWorkerTelemetry({
    env: pubEnv,
    sessionStorage: pubSession,
    localStorage: pubLocal,
    fetchImpl: fakeFetch,
    now: 2_000_000
  });
  assert.equal(first.status, "ready");
  assert.equal(first.usedHit, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, "POST");
  assert.equal(pubSession.getItem(TELEMETRY_HIT_KEY), "1");
  assert.ok(pubSession.getItem(TELEMETRY_CACHE_KEY));

  const second = await resolveWorkerTelemetry({
    env: pubEnv,
    sessionStorage: pubSession,
    localStorage: pubLocal,
    fetchImpl: fakeFetch,
    now: 2_010_000
  });
  assert.equal(second.fromCache, true);
  assert.equal(calls.length, 1);

  const third = await resolveWorkerTelemetry({
    env: pubEnv,
    sessionStorage: pubSession,
    localStorage: pubLocal,
    fetchImpl: fakeFetch,
    now: 2_070_000
  });
  assert.equal(third.fromCache, false);
  assert.equal(third.usedHit, false);
  assert.equal(calls[1].method, "GET");

  const offlineRes = await resolveWorkerTelemetry({
    env: pubEnv,
    sessionStorage: makeMemoryStorage(),
    localStorage: makeMemoryStorage(),
    fetchImpl: async () => {
      throw new Error("Network down");
    }
  });
  assert.equal(offlineRes.status, "offline");
  assert.equal(offlineRes.snapshot, null);
});
