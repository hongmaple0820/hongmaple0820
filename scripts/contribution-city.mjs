import { writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = resolve(ROOT, "assets/contribution-city.svg");
const LOGIN = "hongmaple0820";
const EXPERIENCE_URL = "https://hongmaple0820.github.io/hongmaple0820/";
const MONO = "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace";
const SERIF = "'Noto Serif SC','Source Han Serif SC','Songti SC','STSong','SimSun',Georgia,serif";
const SANS = "'Noto Sans SC','PingFang SC','Microsoft YaHei',Arial,sans-serif";
const esc = s => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const QUERY = `query($login:String!){
  user(login:$login){
    contributionsCollection{
      contributionCalendar{
        totalContributions
        weeks{ contributionDays{ date contributionCount contributionLevel } }
      }
    }
  }
}`;

export function levelIndex(level) {
  return { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 }[level] ?? 0;
}

// Pure renderer so the isometric projection can be unit-tested without network access.
export function renderCity(days, meta = {}) {
  const W = 1200, H = 460;
  const tileW = 13, tileT = 4.2, topT = 5.2;
  const originX = 170, originY = 132;
  const cells = [];
  let total = 0, active = 0, max = 0, maxDate = "";
  days.forEach((d, i) => {
    const count = Math.max(0, Number(d.count) || 0);
    const lvl = d.level != null ? Number(d.level) : (count === 0 ? 0 : Math.min(4, 1 + Math.floor(Math.log2(count))));
    total += count; if (count > 0) active += 1;
    if (count > max) { max = count; maxDate = d.date || ""; }
    cells.push({ i, count, lvl });
  });
  const weekOf = i => Math.floor(i / 7), dayOf = i => i % 7;
  // Isometric cube for each day: height grows with sqrt(count), sorted back-to-front.
  const faces = [];
  const sorted = [...cells].sort((a, b) => (weekOf(a.i) + dayOf(a.i)) - (weekOf(b.i) + dayOf(b.i)));
  for (const c of sorted) {
    const u = weekOf(c.i), v = dayOf(c.i);
    const gx = originX + (u - v) * tileW;
    const gy = originY + (u + v) * tileT;
    const h = c.count > 0 ? Math.min(92, 9 + Math.sqrt(c.count) * 10.5) : 0;
    const col = ["#1B2531", "#6E362B", "#A8432F", "#DA6A45", "#F0A35E", "#FFD79A"][c.lvl];
    const left = ["#1B2531", "#4E261F", "#7A2F22", "#A64A2D", "#C4753C", "#E3A863"][c.lvl];
    if (c.count === 0) {
      faces.push(`<path d="M${gx} ${gy - tileT}L${gx + tileW} ${gy}L${gx} ${gy + tileT}L${gx - tileW} ${gy}Z" fill="#141C26" opacity=".55"/>`);
      continue;
    }
    const top = `<path d="M${gx} ${gy - h - topT}L${gx + tileW} ${gy - h}L${gx} ${gy - h + topT}L${gx - tileW} ${gy - h}Z" fill="${col}"/>`;
    const lf = `<path d="M${gx - tileW} ${gy - h}L${gx} ${gy - h + topT}L${gx} ${gy + topT}L${gx - tileW} ${gy}Z" fill="${left}"/>`;
    const rf = `<path d="M${gx + tileW} ${gy - h}L${gx} ${gy - h + topT}L${gx} ${gy + topT}L${gx + tileW} ${gy}Z" fill="${left}" opacity=".72"/>`;
    // A tiny lit window band on tall buildings adds life.
    const win = c.lvl >= 3 ? `<path d="M${gx - tileW + 4} ${gy - h * .62}L${gx - 4} ${gy - h * .62 + tileT * .7}" stroke="#FFF0C8" stroke-opacity=".55" stroke-width="1.4"/>` : "";
    const spark = c.lvl >= 4 ? `<circle class="twinkle" style="--d:${(c.i % 7) * .4}s" cx="${gx}" cy="${gy - h - 2}" r="2.2" fill="#FFF6DC"/>` : "";
    faces.push(lf + rf + top + win + spark);
  }
  const streakNote = meta.note ? esc(meta.note) : "每一块砖，都是一次认真提交。";
  const levelLegend = ["#1B2531", "#6E362B", "#A8432F", "#DA6A45", "#FFD79A"];
  const legend = levelLegend.map((c, i) => `<rect x="${i * 15}" y="0" width="11" height="11" rx="3" fill="${c}"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
<title id="title">鸿枫的贡献之城 · HongMaple Contribution City</title>
<desc id="desc">Isometric 3D city generated from real GitHub contribution data: ${total} contributions across ${active} active days from ${esc(LOGIN)}. Each tower is one day; its height grows with that day's commits.</desc>
<defs>
<linearGradient id="bg" x2="0" y2="1"><stop stop-color="#121A24"/><stop offset=".55" stop-color="#0D141D"/><stop offset="1" stop-color="#080C12"/></linearGradient>
<radialGradient id="glow"><stop stop-color="#E17B4A" stop-opacity=".34"/><stop offset="1" stop-color="#E17B4A" stop-opacity="0"/></radialGradient>
<linearGradient id="plate" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFFFFF" stop-opacity=".1"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".02"/></linearGradient>
<linearGradient id="fadeBottom" x2="0" y2="1"><stop offset=".72" stop-color="#080C12" stop-opacity="0"/><stop offset="1" stop-color="#080C12" stop-opacity=".92"/></linearGradient>
</defs>
<style>
.twinkle{animation:tw 2.6s ease-in-out infinite;animation-delay:var(--d,0s)}@keyframes tw{0%,100%{opacity:.25}50%{opacity:1}}
.rise{animation:rise 9s ease-in-out infinite alternate}@keyframes rise{from{transform:translateY(-3px)}to{transform:translateY(4px)}}
.beam{animation:beam 12s ease-in-out infinite alternate}@keyframes beam{from{opacity:.35}to{opacity:.85}}
@media(prefers-reduced-motion:reduce){.twinkle,.rise,.beam{animation:none}}
</style>
<rect width="${W}" height="${H}" fill="url(#bg)"/>
<circle cx="620" cy="210" r="360" fill="url(#glow)"/>
<g class="beam" opacity=".5"><polygon points="520,0 560,0 700,320 540,320" fill="#F0A35E" opacity=".07"/><polygon points="860,0 892,0 940,300 840,300" fill="#FFD79A" opacity=".06"/></g>
<g fill="#F8E7C7">${Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 173 + 61) % 1160 + 20}" cy="${(i * 61 + 23) % 180 + 12}" r="${((i % 3) * .3 + .5).toFixed(1)}" opacity="${(.2 + (i % 4) * .12).toFixed(2)}"/>`).join("")}</g>
<!-- isometric ground plate -->
<g transform="translate(0 6)">
<path d="M${originX} ${originY - tileT}L${originX + 53 * tileW} ${originY + 52 * tileT}L${originX + 46 * tileW} ${originY + 59 * tileT}L${originX - 7 * tileW} ${originY + 6 * tileT}Z" fill="url(#plate)" stroke="#FFFFFF" stroke-opacity=".12"/>
<path d="M${originX} ${originY - tileT + 9}L${originX - 7 * tileW} ${originY + 6 * tileT + 9}L${originX + 46 * tileW} ${originY + 59 * tileT + 9}L${originX + 53 * tileW} ${originY + 52 * tileT + 9}" fill="none" stroke="#E17B4A" stroke-opacity=".3" stroke-width="1.2"/>
</g>
<g class="rise">${faces.join("")}</g>
<rect y="330" width="${W}" height="130" fill="url(#fadeBottom)"/>
<!-- headline -->
<g transform="translate(58 58)">
<text fill="#E17B4A" font-family="${MONO}" font-size="10.5" letter-spacing="3">HONGMAPLE / CONTRIBUTION CITY</text>
<text y="46" fill="#FFF7E9" font-family="${SERIF}" font-size="34" font-weight="600" letter-spacing="1.5">一年的代码，长成一座城。</text>
<text y="72" fill="#E9DCC8" font-family="${SANS}" font-size="12.5" opacity=".85">${streakNote}</text>
</g>
<!-- stats card -->
<g transform="translate(700 52)">
<rect width="442" height="86" rx="20" fill="url(#plate)" stroke="#FFFFFF" stroke-opacity=".14"/>
<g transform="translate(26 48)"><text font-family="${SERIF}" font-size="34" font-weight="700" fill="#FFD79A">${total}</text><text x="4" y="22" font-family="${SANS}" font-size="11" fill="#C9C1B4">次贡献 · 近一年 / LAST 12 MONTHS</text></g>
<line x1="212" y1="20" x2="212" y2="66" stroke="#FFFFFF" stroke-opacity=".12"/>
<g transform="translate(234 38)"><text font-family="${MONO}" font-size="9" letter-spacing="1.6" fill="#E17B4A">ACTIVE DAYS</text><text y="22" font-family="${MONO}" font-size="16" fill="#FFF3DC">${active} 天</text></g>
<g transform="translate(330 38)"><text font-family="${MONO}" font-size="9" letter-spacing="1.6" fill="#E17B4A">PEAK DAY</text><text y="22" font-family="${MONO}" font-size="16" fill="#FFF3DC">${max} 次</text></g>
</g>
<!-- legend + CTA -->
<g transform="translate(58 408)"><text font-family="${SANS}" font-size="10.5" fill="#9C958A">少</text><g transform="translate(22 -10)">${legend}</g><text x="82" y="0" font-family="${SANS}" font-size="10.5" fill="#9C958A">多 · 每一座塔都是一天，高度来自真实提交</text></g>
<g transform="translate(930 394)"><a href="${EXPERIENCE_URL}?theme=works&amp;lang=zh" target="_blank"><rect width="212" height="34" rx="17" fill="url(#plate)" stroke="#E17B4A" stroke-opacity=".55"/><text x="20" y="21.5" fill="#FFF3DC" font-family="${SANS}" font-size="11.5" letter-spacing="1.2">走进作品星图 <tspan font-family="${MONO}" font-size="10">3D ↗</tspan></text></a></g>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="20" fill="none" stroke="#FFFFFF" stroke-opacity=".14"/>
</svg>`;
}

export async function fetchContributions() {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || (() => { try { return execFileSync("gh", ["auth", "token"], { encoding: "utf8" }).trim(); } catch { return ""; } })();
  if (!token) throw new Error("No GitHub token available (set GITHUB_TOKEN or run `gh auth login`).");
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: "Bearer " + token, "content-type": "application/json", "user-agent": "hongmaple-profile-city" },
    body: JSON.stringify({ query: QUERY, variables: { login: LOGIN } })
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error("GitHub GraphQL failed: " + JSON.stringify(json.errors || json));
  const cal = json.data.user.contributionsCollection.contributionCalendar;
  const days = cal.weeks.flatMap(w => w.contributionDays).map(d => ({ date: d.date, count: d.contributionCount, level: levelIndex(d.contributionLevel) }));
  return { total: cal.totalContributions, days };
}

async function main() {
  const { days } = await fetchContributions();
  const svg = renderCity(days);
  await writeFile(OUTPUT, svg, "utf8");
  console.log(`Rendered contribution city from ${days.length} real days (${days.reduce((s, d) => s + d.count, 0)} contributions).`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main().catch(e => { console.error(e); process.exitCode = 1; });
