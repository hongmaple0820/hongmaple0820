// HongMaple v8 Studio Edge API Worker (api.blog.hongmaple.top)
// Dual-purpose zero-cost Cloudflare Worker:
//   1. NetEase Cloud Music proxy (/api/music/playlist, /search, /song, /lyric)
//      with Edge Cache, VIP 30s trial detection, and Meting fallback.
//   2. Umami Analytics proxy (/api/stats/overview) keeping API secrets server-side
//      with 5-minute Edge Cache and clean unconfigured status payload.

const NETEASE_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Referer: "https://music.163.com/",
  Origin: "https://music.163.com"
};

const DEFAULT_ORIGINS = [
  "https://blog.hongmaple.top",
  "https://hongmaple0820.github.io",
  "https://scale-os.hongmaple.top"
];

export function isAllowedOrigin(origin, env = {}) {
  if (!origin) return true;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) return true;
  const configured = String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean);
  const allowlist = configured.length ? configured : DEFAULT_ORIGINS;
  return allowlist.includes(origin);
}

export function corsHeaders(origin, env = {}) {
  const allowed = origin && isAllowedOrigin(origin, env) ? origin : DEFAULT_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin"
  };
}

export function jsonResponse(data, { status = 200, ttl = 0, origin = "", env = {} } = {}) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": ttl > 0 ? `public, max-age=${ttl}, s-maxage=${ttl}` : "no-store",
    ...corsHeaders(origin, env)
  };
  return new Response(JSON.stringify(data), { status, headers });
}

export function extractPlaylistId(raw) {
  const s = String(raw || "").trim();
  if (/^\d{4,16}$/.test(s)) return s;
  const match = s.match(/[?&]id=(\d{4,16})/i) || s.match(/playlist\/(\d{4,16})/i);
  return match ? match[1] : "";
}

export function normalizeTrack(raw) {
  if (!raw || typeof raw !== "object") return null;
  const id = String(raw.id || raw.songId || "").trim();
  if (!id) return null;
  const artistsArr = Array.isArray(raw.ar)
    ? raw.ar
    : Array.isArray(raw.artists)
      ? raw.artists
      : [];
  const artist =
    artistsArr
      .map(a => a?.name)
      .filter(Boolean)
      .join(" / ") ||
    String(raw.artist || raw.author || "Unknown Artist");
  const album = raw.al?.name || raw.album?.name || String(raw.album || "");
  const cover = String(raw.al?.picUrl || raw.album?.picUrl || raw.pic || raw.cover || "").replace(
    /^http:\/\//i,
    "https://"
  );
  const durationMs = Number(raw.dt || raw.duration || 0);
  const fee = Number(raw.fee ?? 0);
  const vip = fee === 1 || fee === 4 || Boolean(raw.vip);
  return {
    id,
    name: String(raw.name || raw.title || "Untitled"),
    artist,
    album,
    cover: cover ? `${cover}${cover.includes("?") ? "" : "?param=240y240"}` : "",
    durationSec: durationMs > 1000 ? Math.round(durationMs / 1000) : Math.round(durationMs),
    vip,
    url: `https://music.163.com/song/media/outer/url?id=${id}.mp3`
  };
}

export function normalizePlaylistPayload(payload, fallbackId = "") {
  const pl = payload?.result || payload?.playlist || payload || {};
  const rawTracks = Array.isArray(pl.tracks) ? pl.tracks : Array.isArray(payload) ? payload : [];
  const tracks = rawTracks.map(normalizeTrack).filter(Boolean).slice(0, 60);
  return {
    ok: true,
    id: String(pl.id || fallbackId),
    name: String(pl.name || "NetEase Playlist"),
    cover: String(pl.coverImgUrl || tracks[0]?.cover || "").replace(/^http:\/\//i, "https://"),
    trackCount: tracks.length,
    tracks
  };
}

export function normalizeSearchPayload(payload, keyword = "") {
  const songs = payload?.result?.songs || payload?.songs || [];
  const tracks = (Array.isArray(songs) ? songs : []).map(normalizeTrack).filter(Boolean).slice(0, 20);
  return {
    ok: true,
    query: keyword,
    trackCount: tracks.length,
    tracks
  };
}

export function normalizeUmamiOverview(statsRaw, pageviewsRaw, topPagesRaw, range = "30d") {
  const num = v => {
    if (typeof v === "number") return v;
    if (v && typeof v === "object" && typeof v.value === "number") return v.value;
    return 0;
  };
  const pageviews = num(statsRaw?.pageviews);
  const visitors = num(statsRaw?.visitors);
  const visits = num(statsRaw?.visits);
  const bounces = num(statsRaw?.bounces);
  const totaltime = num(statsRaw?.totaltime);
  const avgDurationSec = visits > 0 ? Math.round(totaltime / visits) : 0;

  const seriesRaw = Array.isArray(pageviewsRaw?.pageviews) ? pageviewsRaw.pageviews : [];
  const sessionsRaw = Array.isArray(pageviewsRaw?.sessions) ? pageviewsRaw.sessions : [];
  const sessionByX = new Map(sessionsRaw.map(pt => [String(pt.x), Number(pt.y || 0)]));
  const series = seriesRaw.map(pt => ({
    date: String(pt.x || "").slice(0, 10),
    views: Number(pt.y || 0),
    visitors: sessionByX.get(String(pt.x || "")) ?? 0
  }));

  const topPages = (Array.isArray(topPagesRaw) ? topPagesRaw : [])
    .slice(0, 10)
    .map(item => ({
      path: String(item.x || item.url || "/"),
      views: Number(item.y || item.views || 0)
    }));

  return {
    ok: true,
    configured: true,
    range,
    pageviews,
    visitors,
    visits,
    bounces,
    avgDurationSec,
    series,
    topPages,
    updatedAt: new Date().toISOString()
  };
}

async function fetchJson(url, options = {}) {
  const res = await fetch(url, options);
  if (!res.ok) throw new Error(`Upstream HTTP ${res.status}`);
  return res.json();
}

async function handleMusicPlaylist(url, env, origin) {
  const id = extractPlaylistId(url.searchParams.get("id") || env.DEFAULT_PLAYLIST_ID || "3778678");
  if (!id) {
    return jsonResponse({ ok: false, error: "Invalid playlist ID" }, { status: 400, origin, env });
  }
  try {
    const data = await fetchJson(`https://music.163.com/api/playlist/detail?id=${encodeURIComponent(id)}`, {
      headers: NETEASE_HEADERS
    });
    const normalized = normalizePlaylistPayload(data, id);
    if (normalized.tracks.length > 0) {
      return jsonResponse(normalized, { ttl: 600, origin, env });
    }
  } catch {
    // Fall through to Meting upstream fallback
  }

  try {
    const meting = await fetchJson(
      `https://api.i-meto.com/meting/api?server=netease&type=playlist&id=${encodeURIComponent(id)}`,
      { headers: { "User-Agent": NETEASE_HEADERS["User-Agent"] } }
    );
    const tracks = (Array.isArray(meting) ? meting : [])
      .slice(0, 60)
      .map((item, idx) => ({
        id: String(item.url || "").match(/id=(\d+)/)?.[1] || `${id}-${idx}`,
        name: String(item.title || item.name || "Untitled"),
        artist: String(item.author || item.artist || "Unknown"),
        album: "",
        cover: String(item.pic || "").replace(/^http:\/\//i, "https://"),
        durationSec: 0,
        vip: false,
        url: String(item.url || "").replace(/^http:\/\//i, "https://"),
        lrcUrl: String(item.lrc || "").replace(/^http:\/\//i, "https://")
      }));
    return jsonResponse(
      { ok: true, id, name: `Playlist #${id}`, cover: tracks[0]?.cover || "", trackCount: tracks.length, tracks, source: "meting-fallback" },
      { ttl: 300, origin, env }
    );
  } catch (err) {
    return jsonResponse(
      { ok: false, error: "Playlist upstream unavailable", detail: String(err?.message || err) },
      { status: 502, origin, env }
    );
  }
}

async function handleMusicSearch(url, env, origin) {
  const q = String(url.searchParams.get("q") || "").trim();
  const limit = Math.min(20, Math.max(1, Number(url.searchParams.get("limit") || 12)));
  if (!q) {
    return jsonResponse({ ok: false, error: "Missing search keyword q" }, { status: 400, origin, env });
  }
  try {
    const body = new URLSearchParams({ s: q, type: "1", limit: String(limit), offset: "0" });
    const data = await fetchJson("https://music.163.com/api/cloudsearch/pc", {
      method: "POST",
      headers: {
        ...NETEASE_HEADERS,
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: body.toString()
    });
    return jsonResponse(normalizeSearchPayload(data, q), { ttl: 300, origin, env });
  } catch (err) {
    return jsonResponse(
      { ok: false, error: "Search upstream unavailable", detail: String(err?.message || err) },
      { status: 502, origin, env }
    );
  }
}

async function handleMusicSong(url, env, origin) {
  const id = String(url.searchParams.get("id") || "").trim();
  if (!/^\d{4,16}$/.test(id)) {
    return jsonResponse({ ok: false, error: "Invalid song ID" }, { status: 400, origin, env });
  }
  try {
    const data = await fetchJson(
      `https://music.163.com/api/song/enhance/player/url?ids=[${id}]&br=320000`,
      { headers: NETEASE_HEADERS }
    );
    const entry = Array.isArray(data?.data) ? data.data[0] : null;
    const playUrl = String(entry?.url || "").replace(/^http:\/\//i, "https://") ||
      `https://music.163.com/song/media/outer/url?id=${id}.mp3`;
    return jsonResponse(
      {
        ok: true,
        id,
        url: playUrl,
        br: Number(entry?.br || 0),
        vip: Boolean(entry?.freeTrialInfo || Number(entry?.fee || 0) === 1),
        freeTrialInfo: entry?.freeTrialInfo || null
      },
      { ttl: 300, origin, env }
    );
  } catch {
    return jsonResponse(
      {
        ok: true,
        id,
        url: `https://music.163.com/song/media/outer/url?id=${id}.mp3`,
        br: 128000,
        vip: false,
        fallback: true
      },
      { ttl: 120, origin, env }
    );
  }
}

async function handleMusicLyric(url, env, origin) {
  const id = String(url.searchParams.get("id") || "").trim();
  if (!/^\d{4,16}$/.test(id)) {
    return jsonResponse({ ok: false, error: "Invalid song ID" }, { status: 400, origin, env });
  }
  try {
    const data = await fetchJson(
      `https://music.163.com/api/song/lyric?id=${encodeURIComponent(id)}&lv=1&tv=1`,
      { headers: NETEASE_HEADERS }
    );
    return jsonResponse(
      {
        ok: true,
        id,
        lrc: String(data?.lrc?.lyric || ""),
        tlyric: String(data?.tlyric?.lyric || "")
      },
      { ttl: 3600, origin, env }
    );
  } catch (err) {
    return jsonResponse(
      { ok: false, id, lrc: "", tlyric: "", error: String(err?.message || err) },
      { status: 502, origin, env }
    );
  }
}

async function handleStatsOverview(url, env, origin) {
  const range = url.searchParams.get("range") === "7d" ? "7d" : "30d";
  const websiteId = String(env.UMAMI_WEBSITE_ID || "").trim();
  const apiKey = String(env.UMAMI_API_KEY || "").trim();
  const baseUrl = String(env.UMAMI_BASE_URL || "https://api.umami.is/v1").replace(/\/+$/, "");

  if (!websiteId || !apiKey) {
    return jsonResponse(
      {
        ok: true,
        configured: false,
        range,
        message: "Configure UMAMI_API_KEY and UMAMI_WEBSITE_ID Worker secrets to enable live site telemetry.",
        pageviews: 0,
        visitors: 0,
        visits: 0,
        bounces: 0,
        avgDurationSec: 0,
        series: [],
        topPages: []
      },
      { ttl: 60, origin, env }
    );
  }

  const days = range === "7d" ? 7 : 30;
  const endAt = Date.now();
  const startAt = endAt - days * 86400_000;
  const headers = {
    Accept: "application/json",
    "x-umami-api-key": apiKey,
    Authorization: `Bearer ${apiKey}`
  };

  try {
    const qs = `startAt=${startAt}&endAt=${endAt}`;
    const [statsRaw, pageviewsRaw, topPagesRaw] = await Promise.all([
      fetchJson(`${baseUrl}/websites/${websiteId}/stats?${qs}`, { headers }),
      fetchJson(`${baseUrl}/websites/${websiteId}/pageviews?${qs}&unit=day&timezone=Asia/Shanghai`, { headers }),
      fetchJson(`${baseUrl}/websites/${websiteId}/metrics?${qs}&type=url`, { headers })
    ]);
    return jsonResponse(normalizeUmamiOverview(statsRaw, pageviewsRaw, topPagesRaw, range), {
      ttl: 300,
      origin,
      env
    });
  } catch (err) {
    return jsonResponse(
      { ok: false, configured: true, error: "Umami upstream request failed", detail: String(err?.message || err) },
      { status: 502, origin, env }
    );
  }
}

export async function handleRequest(request, env = {}, ctx = null) {
  const url = new URL(request.url);
  const origin = request.headers.get("Origin") || "";

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(origin, env) });
  }
  if (request.method !== "GET") {
    return jsonResponse({ ok: false, error: "Method not allowed" }, { status: 405, origin, env });
  }

  // Cloudflare Edge Cache lookup when running inside Workers runtime
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const cacheKey = new Request(url.toString(), { method: "GET" });
  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const cloned = new Response(cached.body, cached);
      const cors = corsHeaders(origin, env);
      for (const [k, v] of Object.entries(cors)) cloned.headers.set(k, v);
      cloned.headers.set("X-Edge-Cache", "HIT");
      return cloned;
    }
  }

  let res;
  if (url.pathname === "/api/health") {
    res = jsonResponse(
      {
        ok: true,
        service: "hongmaple-studio-api",
        umamiConfigured: Boolean(env.UMAMI_WEBSITE_ID && env.UMAMI_API_KEY),
        now: new Date().toISOString()
      },
      { ttl: 30, origin, env }
    );
  } else if (url.pathname === "/api/music/playlist") {
    res = await handleMusicPlaylist(url, env, origin);
  } else if (url.pathname === "/api/music/search") {
    res = await handleMusicSearch(url, env, origin);
  } else if (url.pathname === "/api/music/song") {
    res = await handleMusicSong(url, env, origin);
  } else if (url.pathname === "/api/music/lyric") {
    res = await handleMusicLyric(url, env, origin);
  } else if (url.pathname === "/api/stats/overview") {
    res = await handleStatsOverview(url, env, origin);
  } else {
    res = jsonResponse({ ok: false, error: "Route not found" }, { status: 404, origin, env });
  }

  if (cache && res.status === 200 && res.headers.get("Cache-Control")?.includes("s-maxage")) {
    const toStore = res.clone();
    if (ctx?.waitUntil) ctx.waitUntil(cache.put(cacheKey, toStore));
    else await cache.put(cacheKey, toStore);
  }

  return res;
}

export default {
  fetch(request, env, ctx) {
    return handleRequest(request, env, ctx);
  }
};
