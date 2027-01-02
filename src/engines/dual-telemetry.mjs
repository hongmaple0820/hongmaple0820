/**
 * Dual-Source Site Telemetry (Maple Skills Pro · pro-analytics-hub v2.1.0)
 *
 * - Source 1 (Vercount): Site PV (`vercount_value_site_pv`) & Site UV (`vercount_value_site_uv`)
 *   via async script injection (`events.vercount.one/js` -> fallback `cn.vercount.one/js`),
 *   with shared-domain guard (`*.github.io` / `*.pages.dev` / `*.vercel.app`).
 * - Source 2 (First-party multi-site Worker `https://stats.hongmaple.top`, `?site=blog`):
 *   Read/Write separated (`GET /api/stats` pure read, `POST /api/hit` session-deduped hit,
 *   `POST /api/ping` online heartbeat). Renders ONLY `online` + `todayUv` so PV/UV sources never mix.
 * - Four Anti-Pollution Gates + Native App Shell Read-Only Mode:
 *   localhost / LAN / native shell (Tauri, Capacitor, file:) / webdriver / bots / prerendering
 *   strictly downgrade to `read-only` (`GET /api/stats` only, never mutating counters).
 */

export const TELEMETRY_API = "https://stats.hongmaple.top";
export const TELEMETRY_SITE = "blog";
export const VERCOUNT_PRIMARY_SCRIPT = "https://events.vercount.one/js";
export const VERCOUNT_FALLBACK_SCRIPT = "https://cn.vercount.one/js";

export const TELEMETRY_TIMEOUT_MS = 10_000;
export const TELEMETRY_CACHE_TTL_MS = 60_000;
export const VERCOUNT_TIMEOUT_MS = 9_000;

export const TELEMETRY_CACHE_KEY = "hm.blog.telemetry:v1";
export const TELEMETRY_HIT_KEY = "hm.blog.telemetry:hit";
export const TELEMETRY_VID_KEY = "hm.blog:vid";

const LOCAL_HOST_RE = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|::1)$/i;
const PRIVATE_LAN_RE = /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;
const SHARED_MIRROR_HOST_RE = /(?:^|\.)(?:github\.io|pages\.dev|vercel\.app)$/i;
const HEADLESS_OR_BOT_UA_RE = /HeadlessChrome|Playwright|Puppeteer|Selenium|PhantomJS|bot\b|crawler|spider/i;
const VALID_VID_RE = /^[A-Za-z0-9_-]{8,64}$/;

export function isNativeAppShell(env) {
  const win = typeof window !== "undefined" ? window : null;
  const proto = String(env?.protocol ?? win?.location?.protocol ?? "").toLowerCase();
  const host = String(env?.hostname ?? win?.location?.hostname ?? "").toLowerCase();
  if (proto === "file:" || proto === "tauri:" || proto === "capacitor:" || proto === "app:") {
    return true;
  }
  if (host === "tauri.localhost" || host.endsWith(".tauri.localhost")) {
    return true;
  }
  if (env?.nativeShell === true) return true;
  if (
    env?.nativeShell === undefined &&
    win &&
    Boolean(win.__TAURI__ || win.__TAURI_INTERNALS__ || win.Capacitor?.isNativePlatform?.())
  ) {
    return true;
  }
  return false;
}

export function isLocalPreviewHost(protocol = "", hostname = "") {
  const proto = String(protocol || "").toLowerCase();
  if (proto !== "https:" && proto !== "http:") return true;
  const h = String(hostname || "").trim().toLowerCase();
  if (!h) return true;
  return LOCAL_HOST_RE.test(h) || h.endsWith(".local") || PRIVATE_LAN_RE.test(h);
}

/**
 * Shared public hosting domains share a single host-keyed bucket on Vercount.
 * Never inject Vercount on mirror/preview domains; keep them in `mirror` state.
 */
export function isSharedMirrorHost(hostname = "") {
  const h = String(hostname || "").trim().toLowerCase();
  if (!h) return false;
  return SHARED_MIRROR_HOST_RE.test(h);
}

/**
 * Four client-side anti-pollution gates (4th gate is per-tab sessionStorage dedupe):
 * 1) Native app shells (Tauri / Capacitor / file:) and localhost / LAN stay read-only
 * 2) navigator.webdriver and automated/crawler user agents never write
 * 3) document.prerendering / visibilityState === 'prerender' never writes
 */
export function shouldCountVisit(env) {
  if (isNativeAppShell(env)) return false;

  const protocol =
    env?.protocol ?? (typeof location !== "undefined" ? location.protocol : "");
  const hostname =
    env?.hostname ?? (typeof location !== "undefined" ? location.hostname : "");
  if (isLocalPreviewHost(protocol, hostname)) return false;

  const webdriver =
    env?.webdriver ?? (typeof navigator !== "undefined" && Boolean(navigator.webdriver));
  if (webdriver) return false;

  const userAgent =
    env?.userAgent ?? (typeof navigator !== "undefined" ? String(navigator.userAgent || "") : "");
  if (userAgent && HEADLESS_OR_BOT_UA_RE.test(userAgent)) return false;

  const prerendering =
    env?.prerendering ??
    (typeof document !== "undefined" &&
      (Boolean(document.prerendering) || document.visibilityState === "prerender"));
  if (prerendering) return false;

  return true;
}

export function canCountWorkerHit(env) {
  return shouldCountVisit(env);
}

/**
 * Returns the telemetry access mode for the current runtime:
 * - 'read-write': real public browser visit, allowed to call POST /api/hit & POST /api/ping
 * - 'read-only' : native shell / localhost / automation / prerender, GET /api/stats only
 */
export function getTelemetryAccessMode(env) {
  return shouldCountVisit(env) ? "read-write" : "read-only";
}

function generateAnonymousVid() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    const hex = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
    return `v${Date.now().toString(36)}-${hex}`;
  }
  return `v${Date.now().toString(36)}-anon0001`;
}

export function getOrCreateTelemetryVisitorId(storage) {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== "undefined"
        ? window.localStorage
        : null;
  try {
    const existing = target?.getItem(TELEMETRY_VID_KEY);
    if (existing && VALID_VID_RE.test(existing)) return existing;
    const generated = generateAnonymousVid();
    target?.setItem(TELEMETRY_VID_KEY, generated);
    return generated;
  } catch {
    return "";
  }
}

function toNonNegInt(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;
  return Math.floor(value);
}

/**
 * Strictly validate Worker response and extract ONLY online + todayUv fields for HUD.
 * Worker pv/uv/todayPv are intentionally excluded to prevent mixed-source counters.
 */
export function parseWorkerSnapshot(raw, expectedSite = TELEMETRY_SITE) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.ok !== true) return null;
  if (raw.site !== expectedSite) return null;

  const online = toNonNegInt(raw.online);
  const todayUv = toNonNegInt(raw.todayUv);
  const onlineCapped = raw.onlineCapped === true;
  const rawHb = raw.heartbeat;
  const heartbeat =
    typeof rawHb === "number" && Number.isFinite(rawHb) && rawHb >= 15 ? Math.floor(rawHb) : 0;

  return {
    site: expectedSite,
    online,
    todayUv,
    onlineCapped,
    heartbeat
  };
}

export function formatOnlineDisplay(online, onlineCapped = false) {
  if (onlineCapped) return "1000+";
  if (typeof online !== "number" || !Number.isFinite(online) || online < 0) return "—";
  return Math.floor(online).toLocaleString("en-US");
}

export function formatTodayUvDisplay(todayUv) {
  if (typeof todayUv !== "number" || !Number.isFinite(todayUv) || todayUv < 0) return "—";
  return Math.floor(todayUv).toLocaleString("en-US");
}

export function hasLandedVercountText(text) {
  const trimmed = String(text ?? "").trim();
  if (!trimmed || trimmed === "—" || trimmed === "-" || trimmed === "...") return false;
  return /\d/.test(trimmed);
}

export function readTelemetryCache(storage, now = Date.now(), expectedSite = TELEMETRY_SITE) {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== "undefined"
        ? window.sessionStorage
        : null;
  if (!target) return null;
  try {
    const raw = target.getItem(TELEMETRY_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.at !== "number") return null;
    if (now - parsed.at >= TELEMETRY_CACHE_TTL_MS) return null;
    const data = parsed.data;
    if (!data || data.site !== expectedSite) return null;
    return {
      site: expectedSite,
      online: toNonNegInt(data.online),
      todayUv: toNonNegInt(data.todayUv),
      onlineCapped: data.onlineCapped === true,
      heartbeat:
        typeof data.heartbeat === "number" && Number.isFinite(data.heartbeat) && data.heartbeat >= 15
          ? Math.floor(data.heartbeat)
          : 0
    };
  } catch {
    return null;
  }
}

export function writeTelemetryCache(snapshot, storage, now = Date.now()) {
  const target =
    storage !== undefined
      ? storage
      : typeof window !== "undefined"
        ? window.sessionStorage
        : null;
  if (!target) return;
  try {
    target.setItem(TELEMETRY_CACHE_KEY, JSON.stringify({ at: now, data: snapshot }));
  } catch {
    // Ignore restricted sessionStorage
  }
}

export function buildWorkerTelemetryUrl(mode, apiBase = TELEMETRY_API, site = TELEMETRY_SITE) {
  const cleanBase = String(apiBase || TELEMETRY_API).replace(/\/+$/, "");
  return `${cleanBase}/api/${mode}?site=${encodeURIComponent(site)}`;
}

export async function fetchWorkerTelemetry(mode, options = {}) {
  const apiBase = options.apiBase ?? TELEMETRY_API;
  const site = options.site ?? TELEMETRY_SITE;
  const timeoutMs = options.timeoutMs ?? TELEMETRY_TIMEOUT_MS;
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== "function") return null;

  const url = buildWorkerTelemetryUrl(mode, apiBase, site);
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  const init =
    mode === "stats"
      ? {
          method: "GET",
          credentials: "omit",
          cache: "no-store",
          ...(controller ? { signal: controller.signal } : {})
        }
      : {
          method: "POST",
          credentials: "omit",
          cache: "no-store",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ vid: options.vid ?? getOrCreateTelemetryVisitorId() }),
          ...(controller ? { signal: controller.signal } : {})
        };

  try {
    const res = await fetchFn(url, init);
    if (!res || !res.ok) return null;
    const json = await res.json();
    return parseWorkerSnapshot(json, site);
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Full Worker telemetry load flow:
 * 1) 60s sessionStorage cache -> instant ready
 * 2) Decide POST /api/hit vs GET /api/stats using 4 anti-pollution gates + native read-only check
 * 3) If POST /api/hit fails, degrade once to pure GET /api/stats
 * 4) If still null, return offline with neutral fallback (never fabricate numbers)
 */
export async function resolveWorkerTelemetry(options = {}) {
  const now = options.now ?? Date.now();
  const site = options.site ?? TELEMETRY_SITE;
  const accessMode = getTelemetryAccessMode(options.env);
  const session =
    options.sessionStorage !== undefined
      ? options.sessionStorage
      : typeof window !== "undefined"
        ? window.sessionStorage
        : null;

  const cached = readTelemetryCache(session, now, site);
  if (cached) {
    return { status: "ready", snapshot: cached, fromCache: true, usedHit: false, accessMode };
  }

  let shouldHit = accessMode === "read-write";
  if (shouldHit && session) {
    try {
      if (session.getItem(TELEMETRY_HIT_KEY)) shouldHit = false;
    } catch {
      // Ignore storage errors
    }
  }

  const vid = options.vid ?? getOrCreateTelemetryVisitorId(options.localStorage);
  const reqOpts = {
    apiBase: options.apiBase,
    site,
    timeoutMs: options.timeoutMs,
    fetchImpl: options.fetchImpl,
    vid
  };

  let snapshot = await fetchWorkerTelemetry(shouldHit ? "hit" : "stats", reqOpts);
  if (shouldHit && snapshot && session) {
    try {
      session.setItem(TELEMETRY_HIT_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  }

  if (!snapshot && shouldHit) {
    snapshot = await fetchWorkerTelemetry("stats", reqOpts);
  }

  if (!snapshot) {
    return { status: "offline", snapshot: null, fromCache: false, usedHit: shouldHit, accessMode };
  }

  writeTelemetryCache(snapshot, session, now);
  return { status: "ready", snapshot, fromCache: false, usedHit: shouldHit, accessMode };
}
