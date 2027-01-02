// Live studio telemetry & "Now / Lab" personal narrative snapshot,
// hydrated automatically from src/generated/telemetry.json (synced by scripts/sync-telemetry.mjs).

import { TELEMETRY } from "@/data/telemetry-types";

export interface NowLabSnapshot {
  focusZh: string;
  focusEn: string;
  locationZh: string;
  locationEn: string;
  timezone: string;
  lat: number;
  lon: number;
  latestCommit: {
    repo: string;
    sha: string;
    messageZh: string;
    messageEn: string;
    workId: string;
    updatedAt: string;
  };
  latestRelease: {
    name: string;
    version: string;
    url: string;
  };
  metrics: {
    contributions: string;
    stars: string;
    works: number;
    repos: number;
  };
}

const topPush = TELEMETRY.recentPushes[0];
const rel = TELEMETRY.latestRelease;

export const NOW_LAB: NowLabSnapshot = {
  focusZh: "正在构建 HongMaple v8 个人工作室 · 音频总线与数据看板",
  focusEn: "Building HongMaple v8 Studio · AudioBus & Telemetry",
  locationZh: "东八区 · 中国杭州",
  locationEn: "UTC+8 · Hangzhou, China",
  timezone: "Asia/Shanghai",
  lat: 30.27,
  lon: 120.15,
  latestCommit: {
    repo: topPush?.repo || "hongmaple0820/hongmaple0820",
    sha: topPush?.name || "hongmaple0820",
    messageZh: `最近推送于 ${String(topPush?.pushedAt || TELEMETRY.generatedAt).slice(0, 10)}`,
    messageEn: `Pushed ${String(topPush?.pushedAt || TELEMETRY.generatedAt).slice(0, 10)}`,
    workId: "memloom",
    updatedAt: String(topPush?.pushedAt || TELEMETRY.generatedAt).slice(0, 10)
  },
  latestRelease: {
    name: rel?.name || "MapleSky",
    version: rel?.version || "v9.6.2",
    url: rel?.url || "https://weather.hongmaple.top/"
  },
  metrics: {
    contributions: TELEMETRY.overview.contributions.toLocaleString("en-US"),
    stars: String(TELEMETRY.overview.stars),
    works: 14,
    repos: TELEMETRY.overview.publicRepos
  }
};
