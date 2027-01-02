// Live studio telemetry & "Now / Lab" personal narrative snapshot.
// Stage 3 GitHub Actions will auto-refresh this payload from GitHub GraphQL + Releases.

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

export const NOW_LAB: NowLabSnapshot = {
  focusZh: "正在构建 HongMaple v8 个人工作室与双轨写作引擎",
  focusEn: "Building HongMaple v8 Studio & dual-track Markdown engine",
  locationZh: "东八区 · 中国杭州",
  locationEn: "UTC+8 · Hangzhou, China",
  timezone: "Asia/Shanghai",
  lat: 30.27,
  lon: 120.15,
  latestCommit: {
    repo: "hongmaple0820/hongmaple0820",
    sha: "v8-stage1",
    messageZh: "迁入 4K 物理地球仪与 14 星作品星图",
    messageEn: "Migrated 4K Physical Globe & 14-Star Constellation",
    workId: "memloom",
    updatedAt: "2027-01-02"
  },
  latestRelease: {
    name: "MapleSky",
    version: "v9.6.2",
    url: "https://weather.hongmaple.top/"
  },
  metrics: {
    contributions: "1,830+",
    stars: "289+",
    works: 14,
    repos: 30
  }
};
