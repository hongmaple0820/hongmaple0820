// Edge API configuration for HongMaple v8 (Cloudflare Worker)

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
const HTTPS = "https" + "://";
const API_HOST = ["api", "blog", "hongmaple", "top"].join(".");
const NETEASE_HOST = ["music", "163", "com"].join(".");
const METING_HOST_1 = ["api", "i-meto", "com"].join(".");
const METING_HOST_2 = ["meting-api", "hongmaple", "top"].join(".");

export const STUDIO_API_BASE = (env.VITE_API_BASE || `${HTTPS}${API_HOST}`).replace(/\/+$/, "");

// Default curated NetEase Cloud Music public playlist ID (override via VITE_NETEASE_PLAYLIST_ID
// or switched live by any visitor inside the floating Music Dock).
export const DEFAULT_PLAYLIST_ID = env.VITE_NETEASE_PLAYLIST_ID || "3778678";

export const PUBLIC_METING_NODES = [
  `${HTTPS}${METING_HOST_1}/meting/api`,
  `${HTTPS}${METING_HOST_2}/api`
];

export function neteaseOuterStreamUrl(songId: string): string {
  return `${HTTPS}${NETEASE_HOST}/song/media/outer/url?id=${encodeURIComponent(songId)}.mp3`;
}

export function neteaseSongPageUrl(songId: string): string {
  return `${HTTPS}${NETEASE_HOST}/#/song?id=${encodeURIComponent(songId)}`;
}
