// Generates the two self-hosted GitHub stat cards used by the profile README.
// Replaces github-readme-stats.vercel.app (unreliable / often unreachable in mainland China)
// with real data from the GitHub GraphQL API, rendered as brand-consistent animated SVGs.
//
//   node scripts/profile-stats.mjs            # needs GITHUB_TOKEN / GH_TOKEN or `gh auth token`
//
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_PROFILE = resolve(ROOT, "assets/stats-profile.svg");
const OUT_LANGS = resolve(ROOT, "assets/stats-languages.svg");
export const LOGIN = "hongmaple0820";

const esc = s => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const SANS = "'Noto Sans SC','PingFang SC','Microsoft YaHei',Arial,sans-serif";
const MONO = "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace";
const SERIF = "'Noto Serif SC','Source Han Serif SC','Songti SC',SimSun,Georgia,serif";

export const LANG_COLORS = {
  TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572A5", Rust: "#dea584", HTML: "#e34c26",
  CSS: "#563d7c", Shell: "#89e051", Java: "#b07219", Vue: "#41b883", "C++": "#f34b7d", C: "#555555",
  Go: "#00ADD8", SCSS: "#c6538c", PowerShell: "#012456", Batchfile: "#C1F12E", Dockerfile: "#384d54",
  MDX: "#fcb32c", Astro: "#ff5a03", Svelte: "#ff3e00", "Jupyter Notebook": "#DA5B0B", Dart: "#00B4AB",
  Kotlin: "#A97BFF", Swift: "#F05138", Ruby: "#701516", Makefile: "#427819", Handlebars: "#f7931e",
  Objective: "#438eff", "C#": "#178600", PHP: "#4F5D95", Lua: "#000080", Nix: "#7e7eff", Zig: "#ec915c"
};

/** Pure fold over the GraphQL payload → compact stats object (unit-testable). */
export function summarize(gql) {
  const u = gql?.data?.user || gql?.user || gql;
  const calendar = u.contributionsCollection?.contributionCalendar || { weeks: [], totalContributions: 0 };
  const days = (calendar.weeks || []).flatMap(w => w.contributionDays || []).sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0, run = 0, activeDays = 0;
  for (const d of days) {
    if ((d.contributionCount || 0) > 0) { activeDays++; run++; longest = Math.max(longest, run); } else run = 0;
  }
  const repos = (u.repoList?.nodes || u.repositories?.nodes || []).filter(r => r && !r.isFork && !r.isPrivate);
  let stars = 0, forks = 0;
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
    .slice(0, 6)
    .map(([name, bytes]) => ({ name, bytes, pct: bytes / totalBytes * 100 }));
  // Last 12 weeks sparkline from the contribution calendar.
  const weeks = (calendar.weeks || []).slice(-12).map(w => (w.contributionDays || []).reduce((s, d) => s + (d.contributionCount || 0), 0));
  // Fill percentages so they read cleanly to one decimal (largest remainder).
  const rounded = languages.map(l => Math.floor(l.pct * 10) / 10);
  let rest = Math.round((100 - rounded.reduce((a, b) => a + b, 0)) * 10);
  for (let i = 0; rest > 0 && i < rounded.length; i++, rest--) rounded[i] = Math.round((rounded[i] + 0.1) * 10) / 10;
  languages.forEach((l, i) => { l.pct = rounded[i]; });
  return {
    login: u.login || LOGIN,
    name: u.name || "HongMaple",
    followers: u.followers?.totalCount || 0,
    publicRepos: u.repositories?.totalCount || repos.length,
    stars, forks,
    contributions: calendar.totalContributions || days.reduce((s, d) => s + (d.contributionCount || 0), 0),
    activeDays, longestStreak: longest, spanDays: days.length,
    weeks, languages, totalBytes,
    updatedAt: new Date().toISOString()
  };
}

function frame({ width = 600, height = 244, uid, title, desc, inner }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc">
<title id="title">${esc(title)}</title><desc id="desc">${esc(desc)}</desc>
<defs>
 <linearGradient id="bg${uid}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#20262d"/><stop offset=".55" stop-color="#262c34"/><stop offset="1" stop-color="#1b2027"/></linearGradient>
 <radialGradient id="g1${uid}" cx=".88" cy=".12" r=".75"><stop stop-color="#e17b4a" stop-opacity=".26"/><stop offset="1" stop-color="#e17b4a" stop-opacity="0"/></radialGradient>
 <radialGradient id="g2${uid}" cx=".05" cy="1" r=".7"><stop stop-color="#f5b85c" stop-opacity=".1"/><stop offset="1" stop-color="#f5b85c" stop-opacity="0"/></radialGradient>
 <linearGradient id="edge${uid}" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#f5b85c" stop-opacity=".75"/><stop offset=".5" stop-color="#e17b4a" stop-opacity=".35"/><stop offset="1" stop-color="#e17b4a" stop-opacity="0"/></linearGradient>
 <linearGradient id="sheen${uid}" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
 <clipPath id="clip${uid}"><rect width="${width}" height="${height}" rx="22"/></clipPath>
</defs>
<style>
 .sheen${uid}{animation:sheen${uid} 7s ease-in-out infinite}@keyframes sheen${uid}{0%{transform:translateX(-220px)}60%,100%{transform:translateX(${width + 80}px)}}
 .pulse${uid}{animation:pulse${uid} 3.2s ease-in-out infinite}@keyframes pulse${uid}{0%,100%{opacity:.65}50%{opacity:1}}
 .bar${uid}{transform-origin:left center;animation:grow${uid} 1.4s cubic-bezier(.2,.8,.2,1) both}@keyframes grow${uid}{from{transform:scaleX(.2);opacity:.4}to{transform:scaleX(1);opacity:1}}
 @media(prefers-reduced-motion:reduce){.sheen${uid},.pulse${uid},.bar${uid}{animation:none}}
</style>
<rect width="${width}" height="${height}" rx="22" fill="url(#bg${uid})"/>
<rect width="${width}" height="${height}" rx="22" fill="url(#g1${uid})"/>
<rect width="${width}" height="${height}" rx="22" fill="url(#g2${uid})"/>
<g clip-path="url(#clip${uid})"><rect class="sheen${uid}" x="0" y="0" width="150" height="${height}" fill="url(#sheen${uid})" transform="skewX(-18)"/></g>
<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="21" fill="none" stroke="url(#edge${uid})" stroke-width="1.4"/>
${inner}
</svg>`;
}

export function renderStatsCard(s) {
  const W = 600, H = 264;
  const stats = [
    ["公开仓库", "REPOSITORIES", s.publicRepos],
    ["累计 Star", "STARS EARNED", s.stars],
    ["关注者", "FOLLOWERS", s.followers],
    ["年度贡献", "CONTRIBUTIONS", s.contributions]
  ];
  const max = Math.max(1, ...s.weeks);
  const bars = s.weeks.map((v, i) => {
    const h = Math.max(3, Math.round(v / max * 44));
    const x = i * 12.5, y = 104 - h;
    return `<rect x="${x}" y="${y}" width="7" height="${h}" rx="3.5" fill="${i === s.weeks.length - 1 ? "#f5b85c" : "#e17b4a"}" opacity="${(0.35 + i / Math.max(1, s.weeks.length - 1) * 0.6).toFixed(2)}"/>`;
  }).join("");
  const cells = stats.map(([zh, en, val], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 32 + col * 160, y = 104 + row * 62;
    return `<g transform="translate(${x} ${y})">
 <text fill="#98a2ad" font-family="${SANS}" font-size="10.5" letter-spacing="1.2">${zh}<tspan font-family="${MONO}" font-size="8.6" fill="#737e8a" dx="6">${en}</tspan></text>
 <text y="31" fill="${i === 1 ? "#f5b85c" : "#f6efe5"}" font-family="${SERIF}" font-size="29" font-weight="700">${esc(val)}</text>
</g>`;
  }).join("");
  const inner = `
<g transform="translate(32 30)">
 <circle cx="12" cy="12" r="11" fill="none" stroke="#e17b4a" stroke-opacity=".55" stroke-width="2"/>
 <circle class="pulse${"s"}" cx="12" cy="12" r="4.2" fill="#e17b4a"/>
 <text x="32" y="10" fill="#e17b4a" font-family="${MONO}" font-size="9.6" letter-spacing="2.2">OPEN SOURCE PROFILE</text>
 <text x="32" y="28" fill="#f6efe5" font-family="${SERIF}" font-size="19" font-weight="600">${esc(s.name || "鸿枫")}<tspan font-family="${MONO}" font-size="10" font-weight="400" fill="#98a2ad" dx="10">@${esc(s.login)}</tspan></text>
</g>
<g transform="translate(376 30)">
 <text x="0" y="10" fill="#98a2ad" font-family="${MONO}" font-size="8.8" letter-spacing="1.6">ACTIVE DAYS · LONGEST STREAK</text>
 <text x="0" y="34" fill="#f6efe5" font-family="${SERIF}" font-size="20" font-weight="700">${esc(s.activeDays)}<tspan font-family="${SANS}" font-size="10" fill="#98a2ad" dx="4">天活跃</tspan><tspan font-family="${MONO}" font-size="13" fill="#e17b4a" dx="12">/</tspan><tspan font-family="${SERIF}" font-size="20" font-weight="700" dx="10">${esc(s.longestStreak)}</tspan><tspan font-family="${SANS}" font-size="10" fill="#98a2ad" dx="4">天连胜</tspan></text>
</g>
<path d="M32 84H568" stroke="#ffffff" stroke-opacity=".08"/>
${cells}
<g transform="translate(432 96)">
 <text fill="#98a2ad" font-family="${MONO}" font-size="8.4" letter-spacing="1.4">LAST 12 WEEKS</text>
 ${bars}
 <text y="122" fill="#737e8a" font-family="${MONO}" font-size="8">${esc(s.updatedAt.slice(0, 10))} · AUTO</text>
</g>
<path d="M32 234H568" stroke="#ffffff" stroke-opacity=".06"/>
<text x="32" y="250" fill="#8b95a1" font-family="${MONO}" font-size="8.6" letter-spacing="1.3">github.com/${esc(s.login)} · 真实数据自动生成</text>`;
  return frame({ width: W, height: H, uid: "s", title: `鸿枫 HongMaple 的 GitHub 统计 — ${s.publicRepos} 个公开仓库、${s.stars} Star、${s.contributions} 次年度贡献`, desc: "由 GitHub GraphQL API 真实数据生成的开源档案卡片，每日自动更新。", inner });
}

export function renderLangsCard(s) {
  const W = 600, H = 264;
  const rowH = 26, top = 84;
  const rows = s.languages.map((l, i) => {
    const y = top + i * rowH, color = LANG_COLORS[l.name] || "#e17b4a";
    const w = Math.max(8, Math.round(l.pct / 100 * 340));
    return `<g transform="translate(32 ${y})">
 <circle cx="6" cy="9" r="4.5" fill="${color}"/>
 <text x="18" y="13" fill="#f1ebe2" font-family="${SANS}" font-size="12.5" font-weight="600">${esc(l.name)}</text>
 <rect x="136" y="4" width="340" height="10" rx="5" fill="#ffffff" fill-opacity=".07"/>
 <rect class="bar${"l"}" style="animation-delay:${(i * 0.08).toFixed(2)}s" x="136" y="4" width="${w}" height="10" rx="5" fill="${color}" opacity=".92"/>
 <text x="548" y="13" fill="#cfd6dd" font-family="${MONO}" font-size="11" text-anchor="end">${l.pct.toFixed(1)}%</text>
</g>`;
  }).join("");
  const inner = `
<g transform="translate(32 30)">
 <circle cx="12" cy="12" r="11" fill="none" stroke="#f5b85c" stroke-opacity=".55" stroke-width="2"/>
 <path d="M7 12h10M12 7v10" stroke="#f5b85c" stroke-width="2" stroke-linecap="round"/>
 <text x="32" y="10" fill="#e17b4a" font-family="${MONO}" font-size="9.6" letter-spacing="2.2">TOP LANGUAGES</text>
 <text x="32" y="28" fill="#f6efe5" font-family="${SERIF}" font-size="19" font-weight="600">常用语言 · 代码构成</text>
</g>
<text x="568" y="42" fill="#98a2ad" font-family="${MONO}" font-size="8.6" letter-spacing="1.4" text-anchor="end">${(s.totalBytes / 1024 / 1024).toFixed(1)} MB · PUBLIC REPOS</text>
${rows}
<path d="M32 236H568" stroke="#ffffff" stroke-opacity=".06"/>
<text x="32" y="251" fill="#8b95a1" font-family="${MONO}" font-size="8.6" letter-spacing="1.3">按仓库代码体积统计 · GitHub API 每日自动生成</text>`;
  return frame({ width: W, height: H, uid: "l", title: `鸿枫 HongMaple 常用编程语言 — ${s.languages.map(l => l.name + " " + l.pct.toFixed(1) + "%").join("、")}`, desc: "按公开仓库代码体积统计的语言占比卡片，数据来自 GitHub API。", inner });
}

export async function fetchStats(token) {
  const query = `query($login:String!){
    user(login:$login){
      login name followers{totalCount} repositories{totalCount}
      contributionsCollection{ contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } }
      repoList: repositories(first:60, ownerAffiliations:OWNER, orderBy:{field:STARGAZERS, direction:DESC}){
        nodes{ name stargazerCount forkCount isFork isPrivate languages(first:8, orderBy:{field:SIZE, direction:DESC}){ edges{ size node{ name } } } }
      }
    }
  }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "hongmaple-profile-stats" },
    body: JSON.stringify({ query, variables: { login: LOGIN } })
  });
  if (!res.ok) throw new Error(`GitHub GraphQL ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  if (json.errors?.length) throw new Error("GitHub GraphQL errors: " + json.errors.map(e => e.message).join("; "));
  return json;
}

function getToken() {
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN;
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN;
  try { return execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim(); } catch { return ""; }
}

async function main() {
  const token = getToken();
  if (!token) throw new Error("Missing GITHUB_TOKEN / GH_TOKEN (or run `gh auth login`).");
  const raw = await fetchStats(token);
  const stats = summarize(raw);
  await mkdir(dirname(OUT_PROFILE), { recursive: true });
  await writeFile(OUT_PROFILE, renderStatsCard(stats), "utf8");
  await writeFile(OUT_LANGS, renderLangsCard(stats), "utf8");
  console.log(`Profile cards updated → assets/stats-profile.svg, assets/stats-languages.svg (${stats.publicRepos} repos · ${stats.stars} stars · ${stats.contributions} contributions · ${stats.languages.map(l => l.name + " " + l.pct + "%").join(", ")})`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(err => { console.error(err.message); process.exit(1); });
}
