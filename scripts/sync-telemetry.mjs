// Sync real GitHub open-source telemetry & Now/Lab activity into src/generated/telemetry.json.
// Usage:
//   node scripts/sync-telemetry.mjs   # reads GITHUB_TOKEN / GH_TOKEN or `gh auth token`

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { LANG_COLORS, LOGIN } from "./profile-stats.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_JSON = resolve(ROOT, "src/generated/telemetry.json");

const GQL_QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, orderBy: { field: PUSHED_AT, direction: DESC }) {
      totalCount
      nodes {
        name
        description
        url
        homepageUrl
        stargazerCount
        forkCount
        pushedAt
        primaryLanguage { name color }
        latestRelease { tagName name publishedAt url }
        languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays { date contributionCount }
        }
      }
    }
  }
}
`;

function bucketLevel(count) {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 10) return 3;
  return 4;
}

export function foldTelemetry(gql) {
  const u = gql?.data?.user || gql?.user || gql || {};
  const calendar = u.contributionsCollection?.contributionCalendar || { weeks: [], totalContributions: 0 };
  const days = (calendar.weeks || [])
    .flatMap(w => w.contributionDays || [])
    .sort((a, b) => a.date.localeCompare(b.date));

  let activeDays = 0;
  let longestStreak = 0;
  let run = 0;
  for (const d of days) {
    if ((d.contributionCount || 0) > 0) {
      activeDays++;
      run++;
      longestStreak = Math.max(longestStreak, run);
    } else {
      run = 0;
    }
  }

  let currentStreak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if ((days[i].contributionCount || 0) > 0) currentStreak++;
    else if (i < days.length - 1) break;
  }

  const repos = (u.repositories?.nodes || []).filter(Boolean);
  let stars = 0;
  let forks = 0;
  const langBytes = new Map();
  for (const r of repos) {
    stars += r.stargazerCount || 0;
    forks += r.forkCount || 0;
    for (const e of r.languages?.edges || []) {
      if (!e?.node?.name) continue;
      langBytes.set(e.node.name, (langBytes.get(e.node.name) || 0) + (e.size || 0));
    }
  }

  const totalBytes = [...langBytes.values()].reduce((a, b) => a + b, 0) || 1;
  const languages = [...langBytes.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([name, bytes]) => ({
      name,
      bytes,
      pct: Math.round((bytes / totalBytes) * 1000) / 10,
      color: LANG_COLORS[name] || "#c85e43"
    }));

  const topRepos = [...repos]
    .sort((a, b) => (b.stargazerCount || 0) - (a.stargazerCount || 0) || String(b.pushedAt || "").localeCompare(String(a.pushedAt || "")))
    .slice(0, 8)
    .map(r => ({
      name: r.name,
      description: r.description || "",
      url: r.url,
      homepageUrl: r.homepageUrl || "",
      stars: r.stargazerCount || 0,
      forks: r.forkCount || 0,
      language: r.primaryLanguage?.name || "",
      languageColor: r.primaryLanguage?.color || LANG_COLORS[r.primaryLanguage?.name] || "#94a3b8",
      pushedAt: String(r.pushedAt || "").slice(0, 10)
    }));

  const recentPushes = [...repos]
    .filter(r => r.pushedAt)
    .sort((a, b) => String(b.pushedAt).localeCompare(String(a.pushedAt)))
    .slice(0, 6)
    .map(r => ({
      repo: `${u.login || LOGIN}/${r.name}`,
      name: r.name,
      url: r.url,
      pushedAt: r.pushedAt,
      language: r.primaryLanguage?.name || "",
      stars: r.stargazerCount || 0
    }));

  const latestReleaseRepo = [...repos]
    .filter(r => r.latestRelease?.tagName)
    .sort((a, b) => String(b.latestRelease.publishedAt || "").localeCompare(String(a.latestRelease.publishedAt || "")))[0];

  const heatmap = days.slice(-364).map(d => {
    const count = Math.max(0, Number(d.contributionCount) || 0);
    return { date: d.date, count, level: bucketLevel(count) };
  });

  const weeklyTrend = (calendar.weeks || [])
    .slice(-16)
    .map(w => ({
      weekStart: w.contributionDays?.[0]?.date || "",
      count: (w.contributionDays || []).reduce((s, d) => s + (d.contributionCount || 0), 0)
    }));

  return {
    source: "github-graphql",
    generatedAt: new Date().toISOString(),
    login: u.login || LOGIN,
    name: u.name || "HongMaple",
    overview: {
      contributions: calendar.totalContributions || days.reduce((s, d) => s + (d.contributionCount || 0), 0),
      stars,
      forks,
      publicRepos: u.repositories?.totalCount || repos.length,
      followers: u.followers?.totalCount || 0,
      activeDays,
      longestStreak,
      currentStreak
    },
    languages,
    topRepos,
    recentPushes,
    latestRelease: latestReleaseRepo
      ? {
          name: latestReleaseRepo.name,
          version: latestReleaseRepo.latestRelease.tagName,
          url: latestReleaseRepo.latestRelease.url,
          publishedAt: String(latestReleaseRepo.latestRelease.publishedAt || "").slice(0, 10)
        }
      : {
          name: "MapleSky",
          version: "v9.6.2",
          url: "https://weather.hongmaple.top/",
          publishedAt: "2027-01-02"
        },
    weeklyTrend,
    heatmap
  };
}

function getToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN.trim();
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN.trim();
  try {
    return execFileSync("gh", ["auth", "token"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "";
  }
}

export async function syncTelemetry() {
  const token = getToken();
  if (!token) throw new Error("Missing GITHUB_TOKEN / GH_TOKEN or `gh auth login`");
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "hongmaple-v8-telemetry"
    },
    body: JSON.stringify({ query: GQL_QUERY, variables: { login: LOGIN } })
  });
  if (!res.ok) throw new Error(`GitHub GraphQL HTTP ${res.status}`);
  const gql = await res.json();
  if (gql.errors?.length) throw new Error(gql.errors[0].message);
  const folded = foldTelemetry(gql);
  await mkdir(resolve(ROOT, "src/generated"), { recursive: true });
  await writeFile(OUT_JSON, JSON.stringify(folded, null, 2) + "\n", "utf8");
  return folded;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const data = await syncTelemetry();
  console.log(
    `Synced live telemetry: ${data.overview.contributions} contributions, ${data.overview.stars} stars, ${data.overview.publicRepos} repos -> src/generated/telemetry.json`
  );
}
