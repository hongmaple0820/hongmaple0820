// Generates the four self-hosted GitHub stat & contribution cards used by the profile README:
//   · assets/stats-profile.svg       — overview stats & 12-week sparkline
//   · assets/stats-languages.svg     — top languages by repository byte share
//   · assets/activity-graph.svg      — 31-day smooth contribution area curve (replaces vercel.app)
//   · assets/contribution-snake.svg  — 52-week contribution heatmap with SMIL amber snake (replaces raw branch)
//
//   node scripts/profile-stats.mjs   # needs GITHUB_TOKEN / GH_TOKEN or `gh auth token`
//
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_PROFILE = resolve(ROOT, "assets/stats-profile.svg");
const OUT_LANGS = resolve(ROOT, "assets/stats-languages.svg");
const OUT_ACTIVITY = resolve(ROOT, "assets/activity-graph.svg");
const OUT_SNAKE = resolve(ROOT, "assets/contribution-snake.svg");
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

function bucketLevel(count) {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 5) return 2;
  if (count <= 10) return 3;
  return 4;
}

/** Pure fold over the GraphQL payload -> compact stats object (unit-testable). */
export function summarize(gql) {
  const u = gql?.data?.user || gql?.user || gql;
  const calendar = u.contributionsCollection?.contributionCalendar || { weeks: [], totalContributions: 0 };
  const days = (calendar.weeks || [])
    .flatMap(w => w.contributionDays || [])
    .sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0, run = 0, activeDays = 0;
  for (const d of days) {
    if ((d.contributionCount || 0) > 0) { activeDays++; run++; longest = Math.max(longest, run); }
    else run = 0;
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
  const rounded = languages.map(l => Math.floor(l.pct * 10) / 10);
  let rest = Math.round((100 - rounded.reduce((a, b) => a + b, 0)) * 10);
  for (let i = 0; rest > 0 && i < rounded.length; i++, rest--) rounded[i] = Math.round((rounded[i] + 0.1) * 10) / 10;
  languages.forEach((l, i) => { l.pct = rounded[i]; });

  const weeks = (calendar.weeks || []).slice(-12).map(w => (w.contributionDays || []).reduce((s, d) => s + (d.contributionCount || 0), 0));
  const recentDays = days.slice(-31).map(d => ({ date: d.date, count: Math.max(0, Number(d.contributionCount) || 0) }));
  const gridDays = days.slice(-364).map(d => {
    const count = Math.max(0, Number(d.contributionCount) || 0);
    return { date: d.date, count, level: bucketLevel(count) };
  });

  return {
    login: u.login || LOGIN,
    name: u.name || "HongMaple",
    followers: u.followers?.totalCount || 0,
    publicRepos: u.repositories?.totalCount || repos.length,
    stars, forks,
    contributions: calendar.totalContributions || days.reduce((s, d) => s + (d.contributionCount || 0), 0),
    activeDays, longestStreak: longest, spanDays: days.length,
    weeks, recentDays, gridDays, languages, totalBytes,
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

function buildSmoothCurve(points) {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function renderActivityGraphCard(s) {
  const W = 1200, H = 320;
  const padL = 70, padR = 46, padT = 86, padB = 56;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const recent = (s.recentDays || []).length ? s.recentDays : [{ date: s.updatedAt.slice(0, 10), count: 0 }];
  const maxVal = Math.max(4, ...recent.map(d => d.count));
  const niceMax = Math.ceil(maxVal / 4) * 4;
  const totalRecent = recent.reduce((acc, d) => acc + d.count, 0);
  const avgRecent = (totalRecent / recent.length).toFixed(1);
  const peak = recent.reduce((best, d) => d.count >= best.count ? d : best, recent[0]);
  const pts = recent.map((d, i) => ({
    ...d,
    x: padL + (recent.length === 1 ? plotW / 2 : (i / (recent.length - 1)) * plotW),
    y: padT + plotH - (d.count / niceMax) * plotH
  }));
  const linePath = buildSmoothCurve(pts);
  const areaPath = `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
  const gridLines = [0, 0.25, 0.5, 0.75, 1].map(t => {
    const y = padT + plotH - t * plotH;
    const label = Math.round(niceMax * t);
    return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="#ffffff" stroke-opacity="${t === 0 ? "0.14" : "0.06"}" stroke-dasharray="${t === 0 ? "" : "4 6"}"/>` +
      `<text x="${padL - 12}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#8b95a1" font-family="${MONO}" font-size="10">${label}</text>`;
  }).join("");
  const labelStep = Math.max(1, Math.floor(pts.length / 6));
  const xLabels = pts.filter((_, i) => i % labelStep === 0 || i === pts.length - 1)
    .map(p => `<text x="${p.x.toFixed(1)}" y="${H - 26}" text-anchor="middle" fill="#8b95a1" font-family="${MONO}" font-size="10">${esc((p.date || "").slice(5))}</text>`)
    .join("");
  const dots = pts.map((p, i) => {
    const isPeak = p.date === peak.date && p.count > 0;
    const isLast = i === pts.length - 1;
    if (isLast) {
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="8" fill="#f5b85c" opacity=".32"><animate attributeName="r" values="6;15;6" dur="2.6s" repeatCount="indefinite"/><animate attributeName="opacity" values=".5;0;.5" dur="2.6s" repeatCount="indefinite"/></circle><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.5" fill="#fff3d6" stroke="#f5b85c" stroke-width="2"/>`;
    }
    if (isPeak) {
      return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="5" fill="#d97745" stroke="#fff3d6" stroke-width="1.6"/>` +
        `<text x="${p.x.toFixed(1)}" y="${Math.max(padT - 8, p.y - 12).toFixed(1)}" text-anchor="middle" fill="#ffd79a" font-family="${MONO}" font-size="10.5" font-weight="700">峰值 ${p.count}</text>`;
    }
    return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${p.count > 0 ? 3 : 2}" fill="${p.count > 0 ? "#e17b4a" : "#444d56"}" opacity="${p.count > 0 ? ".9" : ".5"}"/>`;
  }).join("");
  const inner = `
<defs>
 <linearGradient id="actArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e17b4a" stop-opacity=".42"/><stop offset=".65" stop-color="#b74735" stop-opacity=".14"/><stop offset="1" stop-color="#b74735" stop-opacity="0"/></linearGradient>
 <linearGradient id="actStroke" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#c65f46"/><stop offset=".55" stop-color="#e17b4a"/><stop offset="1" stop-color="#ffd79a"/></linearGradient>
</defs>
<g transform="translate(36 28)">
 <circle cx="9" cy="10" r="8" fill="none" stroke="#e17b4a" stroke-opacity=".55" stroke-width="1.8"/>
 <circle cx="9" cy="10" r="3.2" fill="#f5b85c"/>
 <text x="26" y="13" fill="#e17b4a" font-family="${MONO}" font-size="10" letter-spacing="2.2">CONTRIBUTION ACTIVITY · 近 ${recent.length} 天提交趋势</text>
 <text x="0" y="40" fill="#f6efe5" font-family="${SERIF}" font-size="22" font-weight="600">自托管贡献曲线 · <tspan fill="#f5b85c">${totalRecent}</tspan> 次提交</text>
</g>
<g transform="translate(${W - 36} 38)" text-anchor="end">
 <text fill="#98a2ad" font-family="${MONO}" font-size="10" letter-spacing="1.2">DAILY AVG <tspan fill="#f6efe5" font-weight="700">${avgRecent}</tspan> · PEAK <tspan fill="#ffd79a" font-weight="700">${peak.count}</tspan></text>
 <text y="19" fill="#737e8a" font-family="${MONO}" font-size="9">${esc(s.updatedAt.slice(0, 10))} · SELF-HOSTED</text>
</g>
${gridLines}
<path d="${areaPath}" fill="url(#actArea)"/>
<path d="${linePath}" fill="none" stroke="url(#actStroke)" stroke-width="3" stroke-linecap="round"/>
${dots}
${xLabels}`;
  return frame({
    width: W, height: H, uid: "a",
    title: `鸿枫 HongMaple 近 ${recent.length} 天贡献曲线 — 累计 ${totalRecent} 次提交，峰值 ${peak.count} 次`,
    desc: "由 GitHub GraphQL API 真实数据生成的自托管贡献曲线，替代易超时的第三方图表服务。",
    inner
  });
}

function buildSnakePath(cols, rows, cell, gap, offsetX, offsetY, cellsMap) {
  const pts = [];
  for (let c = 0; c < cols; c++) {
    const colOrder = c % 2 === 0 ? [0, 1, 2, 3, 4, 5, 6] : [6, 5, 4, 3, 2, 1, 0];
    let targetRow = colOrder[Math.floor(rows / 2)];
    let bestLvl = -1;
    for (const r of colOrder) {
      const lvl = cellsMap.get(`${c},${r}`)?.level ?? 0;
      if (lvl > bestLvl) { bestLvl = lvl; targetRow = r; }
    }
    const x = offsetX + c * (cell + gap) + cell / 2;
    const y = offsetY + targetRow * (cell + gap) + cell / 2;
    pts.push(`${c === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(" ");
}

export function renderContributionSnakeCard(s) {
  const W = 1200, H = 240;
  const cols = 52, rows = 7, cell = 16, gap = 5;
  const gridW = cols * cell + (cols - 1) * gap;
  const offsetX = Math.round((W - gridW) / 2);
  const offsetY = 74;
  const colors = ["#1f262e", "#5a2f26", "#8c3c2a", "#c9623e", "#f5b85c"];
  const grid = (s.gridDays || []).slice(-cols * rows);
  const padCount = Math.max(0, cols * rows - grid.length);
  const padded = Array.from({ length: padCount }, () => ({ date: "", count: 0, level: 0 })).concat(grid);
  const cellsMap = new Map();
  const rects = padded.map((d, idx) => {
    const c = Math.floor(idx / rows);
    const r = idx % rows;
    cellsMap.set(`${c},${r}`, d);
    const x = offsetX + c * (cell + gap);
    const y = offsetY + r * (cell + gap);
    const fill = colors[Math.min(4, Math.max(0, d.level || 0))];
    const glow = d.level >= 4 ? ` stroke="#ffe3a8" stroke-opacity=".55" stroke-width="1"` : "";
    return `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="4" fill="${fill}"${glow}/>`;
  }).join("");
  const snakePath = buildSnakePath(cols, rows, cell, gap, offsetX, offsetY, cellsMap);
  const legend = colors.map((col, i) => `<rect x="${i * 15}" y="0" width="11" height="11" rx="3" fill="${col}"/>`).join("");
  const inner = `
<g transform="translate(56 30)">
 <text fill="#e17b4a" font-family="${MONO}" font-size="9.6" letter-spacing="2.2">CONTRIBUTION SNAKE · 全年提交热力图</text>
 <text y="26" fill="#f6efe5" font-family="${SERIF}" font-size="18" font-weight="600">52 周真实代码足迹 · 流光巡游</text>
</g>
<g transform="translate(${W - 150} 36)">
 <text x="-10" y="9" text-anchor="end" fill="#8b95a1" font-family="${SANS}" font-size="10">少</text>
 ${legend}
 <text x="82" y="9" fill="#8b95a1" font-family="${SANS}" font-size="10">多</text>
</g>
<g>${rects}</g>
<path d="${snakePath}" fill="none" stroke="#ffd79a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-opacity=".18"/>
<path d="${snakePath}" fill="none" stroke="#ffcf7d" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="110 2400" stroke-opacity=".95">
 <animate attributeName="stroke-dashoffset" values="120;-1650" dur="14s" repeatCount="indefinite"/>
</path>
<circle r="6" fill="#fff4d6" stroke="#e17b4a" stroke-width="2">
 <animateMotion dur="14s" repeatCount="indefinite" path="${snakePath}"/>
</circle>
<text x="56" y="226" fill="#7f8995" font-family="${MONO}" font-size="9" letter-spacing="1.2">${esc(s.updatedAt.slice(0, 10))} · ${s.contributions} CONTRIBUTIONS · SELF-HOSTED (NO REMOTE BRANCH TIMEOUT)</text>`;
  return frame({
    width: W, height: H, uid: "n",
    title: `鸿枫 HongMaple 全年贡献热力蛇图 — ${s.contributions} 次年度贡献`,
    desc: "由 GitHub GraphQL API 真实数据生成的自托管 52 周热力蛇图，零外链依赖。",
    inner
  });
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
  await Promise.all([
    writeFile(OUT_PROFILE, renderStatsCard(stats), "utf8"),
    writeFile(OUT_LANGS, renderLangsCard(stats), "utf8"),
    writeFile(OUT_ACTIVITY, renderActivityGraphCard(stats), "utf8"),
    writeFile(OUT_SNAKE, renderContributionSnakeCard(stats), "utf8")
  ]);
  console.log(`Profile cards updated → stats-profile.svg, stats-languages.svg, activity-graph.svg, contribution-snake.svg (${stats.publicRepos} repos · ${stats.stars} stars · ${stats.contributions} contributions)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(err => { console.error(err.message); process.exit(1); });
}
