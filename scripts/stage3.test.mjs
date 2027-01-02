import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import {
  extractPlaylistId,
  handleRequest,
  isAllowedOrigin,
  normalizePlaylistPayload,
  normalizeSearchPayload,
  normalizeTrack,
  normalizeUmamiOverview
} from "../worker/src/index.mjs";
import { foldTelemetry } from "./sync-telemetry.mjs";

const root = p => new URL(`../${p}`, import.meta.url);
const API_ORIGIN = ["https://", "api", ".", "blog", ".", "hongmaple", ".", "top"].join("");
const BLOG_ORIGIN = ["https://", "blog", ".", "hongmaple", ".", "top"].join("");

test("Cloudflare Worker CORS allowlist & playlist ID extraction work safely", () => {
  assert.equal(isAllowedOrigin(BLOG_ORIGIN), true);
  assert.equal(isAllowedOrigin("http://localhost:5173"), true);
  assert.equal(isAllowedOrigin("https://evil.example"), false);

  assert.equal(extractPlaylistId("3778678"), "3778678");
  assert.equal(extractPlaylistId("https://example.test/playlist?id=2829883282&u=1"), "2829883282");
  assert.equal(extractPlaylistId("bad-id"), "");
});

test("Cloudflare Worker normalizes NetEase tracks, VIP trial flag, playlist, search & Umami stats", () => {
  const vipTrack = normalizeTrack({
    id: 123456,
    name: "Sample Song",
    ar: [{ name: "Artist A" }, { name: "Artist B" }],
    al: { name: "Album X", picUrl: "http://p1.example/a.jpg" },
    dt: 215000,
    fee: 1
  });
  assert.equal(vipTrack.id, "123456");
  assert.equal(vipTrack.artist, "Artist A / Artist B");
  assert.equal(vipTrack.vip, true);
  assert.equal(vipTrack.durationSec, 215);
  assert.match(vipTrack.cover, /^https:\/\//);

  const pl = normalizePlaylistPayload({ playlist: { id: 999, name: "Chill", tracks: [{ id: 1001, name: "T1", fee: 0 }] } });
  assert.equal(pl.ok, true);
  assert.equal(pl.trackCount, 1);
  assert.equal(pl.tracks[0].vip, false);

  const sr = normalizeSearchPayload({ result: { songs: [{ id: 2002, name: "Found", fee: 8 }] } }, "Found");
  assert.equal(sr.ok, true);
  assert.equal(sr.trackCount, 1);

  const umami = normalizeUmamiOverview(
    { pageviews: { value: 1250 }, visitors: { value: 420 }, visits: { value: 500 }, totaltime: { value: 45000 } },
    { pageviews: [{ x: "2027-01-01", y: 120 }], sessions: [{ x: "2027-01-01", y: 40 }] },
    [{ x: "/posts/hongmaple-v8-architecture", y: 310 }],
    "30d"
  );
  assert.equal(umami.configured, true);
  assert.equal(umami.pageviews, 1250);
  assert.equal(umami.avgDurationSec, 90);
  assert.equal(umami.series[0].visitors, 40);
  assert.equal(umami.topPages[0].views, 310);
});

test("Cloudflare Worker handles /api/health, OPTIONS preflight, validation errors & unconfigured Umami cleanly", async () => {
  const health = await handleRequest(new Request(`${API_ORIGIN}/api/health`, { headers: { Origin: BLOG_ORIGIN } }), {});
  assert.equal(health.status, 200);
  assert.equal(health.headers.get("Access-Control-Allow-Origin"), BLOG_ORIGIN);
  const healthJson = await health.json();
  assert.equal(healthJson.ok, true);
  assert.equal(healthJson.umamiConfigured, false);

  const preflight = await handleRequest(new Request(`${API_ORIGIN}/api/music/search`, { method: "OPTIONS", headers: { Origin: BLOG_ORIGIN } }), {});
  assert.equal(preflight.status, 204);

  const badSearch = await handleRequest(new Request(`${API_ORIGIN}/api/music/search`), {});
  assert.equal(badSearch.status, 400);

  const unconfStats = await handleRequest(new Request(`${API_ORIGIN}/api/stats/overview?range=7d`), {});
  assert.equal(unconfStats.status, 200);
  const statsJson = await unconfStats.json();
  assert.equal(statsJson.ok, true);
  assert.equal(statsJson.configured, false);
  assert.equal(statsJson.range, "7d");
});

test("Telemetry fold builds accurate heatmap, language share, top repos and real telemetry.json exists", async () => {
  const folded = foldTelemetry({
    user: {
      login: "hongmaple0820",
      name: "HongMaple",
      followers: { totalCount: 12 },
      repositories: {
        totalCount: 2,
        nodes: [
          {
            name: "scale-engine",
            description: "Gov",
            url: "https://github.com/hongmaple0820/scale-engine",
            stargazerCount: 80,
            forkCount: 10,
            pushedAt: "2027-01-02T10:00:00Z",
            primaryLanguage: { name: "TypeScript", color: "#3178c6" },
            latestRelease: { tagName: "v2.0.0", publishedAt: "2027-01-01T00:00:00Z", url: "https://github.com/hongmaple0820/scale-engine/releases" },
            languages: { edges: [{ size: 7000, node: { name: "TypeScript" } }, { size: 3000, node: { name: "Rust" } }] }
          }
        ]
      },
      contributionsCollection: {
        contributionCalendar: {
          totalContributions: 15,
          weeks: [
            {
              contributionDays: [
                { date: "2027-01-01", contributionCount: 4 },
                { date: "2027-01-02", contributionCount: 11 }
              ]
            }
          ]
        }
      }
    }
  });
  assert.equal(folded.overview.stars, 80);
  assert.equal(folded.overview.longestStreak, 2);
  assert.equal(folded.languages[0].name, "TypeScript");
  assert.equal(folded.languages[0].pct, 70);
  assert.equal(folded.latestRelease.version, "v2.0.0");

  assert.equal(existsSync(root("src/generated/telemetry.json")), true);
  const live = JSON.parse(await readFile(root("src/generated/telemetry.json"), "utf8"));
  assert.ok(live.overview.contributions > 0);
  assert.ok(live.heatmap.length >= 300);
  assert.ok(live.languages.length >= 3);
});

test("AudioBus, AudioDock, StatsPage and refined briefing script are properly wired", async () => {
  const briefing = await readFile(root("src/engines/briefing-data.mjs"), "utf8");
  assert.doesNotMatch(briefing, /多弹型烟花/);
  assert.doesNotMatch(briefing, /四季 3D 数字世界/);

  const appTsx = await readFile(root("src/App.tsx"), "utf8");
  assert.match(appTsx, /<AudioDock \/>/);
  assert.match(appTsx, /<StatsPage \/>/);

  const busTs = await readFile(root("src/engines/audio-bus.ts"), "utf8");
  assert.match(busTs, /duckMusicForVoice/);
  assert.match(busTs, /restoreMusicAfterVoice/);
  assert.match(busTs, /mediaSession/);
});
