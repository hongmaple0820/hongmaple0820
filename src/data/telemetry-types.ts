import rawTelemetry from "@/generated/telemetry.json";

export interface TelemetryLanguage {
  name: string;
  bytes: number;
  pct: number;
  color: string;
}

export interface TelemetryRepo {
  name: string;
  description: string;
  url: string;
  homepageUrl: string;
  stars: number;
  forks: number;
  language: string;
  languageColor: string;
  pushedAt: string;
}

export interface TelemetryPush {
  repo: string;
  name: string;
  url: string;
  pushedAt: string;
  language: string;
  stars: number;
}

export interface TelemetryHeatmapDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface TelemetrySnapshot {
  source: string;
  generatedAt: string;
  login: string;
  name: string;
  overview: {
    contributions: number;
    stars: number;
    forks: number;
    publicRepos: number;
    followers: number;
    activeDays: number;
    longestStreak: number;
    currentStreak: number;
  };
  languages: TelemetryLanguage[];
  topRepos: TelemetryRepo[];
  recentPushes: TelemetryPush[];
  latestRelease: {
    name: string;
    version: string;
    url: string;
    publishedAt: string;
  };
  weeklyTrend: Array<{ weekStart: string; count: number }>;
  heatmap: TelemetryHeatmapDay[];
}

export const TELEMETRY = rawTelemetry as TelemetrySnapshot;
