// Two animated README stage cards for the v5 "3D 互动世界" section:
//   · assets/stage-globe.svg  — hand-turned 3D globe with seven city beacons
//   · assets/stage-voice.svg  — voice guide: 2026 review, 2027 outlook, projects
// Both are self-contained animated SVGs (SMIL + CSS, no script, no external fonts),
// wrapped in links that open the real interactive experience on GitHub Pages.
//
//   node scripts/stage-cards.mjs
//
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_GLOBE = resolve(ROOT, "assets/stage-globe.svg");
const OUT_VOICE = resolve(ROOT, "assets/stage-voice.svg");
export const GLOBE_URL = "https://hongmaple0820.github.io/hongmaple0820/?theme=globe&lang=zh";
export const VOICE_URL = "https://hongmaple0820.github.io/hongmaple0820/?theme=globe&voice=all&lang=zh";
const SANS = "'Noto Sans SC','PingFang SC','Microsoft YaHei',Arial,sans-serif";
const MONO = "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace";
const SERIF = "'Noto Serif SC','Source Han Serif SC','Songti SC',SimSun,Georgia,serif";
const esc = s => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

const W = 620, H = 300;

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function stars(seed, count, minX = 20) {
  const rnd = seeded(seed);
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = minX + rnd() * (W - 24 - minX), y = 18 + rnd() * (H - 36), r = 0.6 + rnd() * 1.3;
    const delay = (rnd() * 4).toFixed(2), dur = (2.6 + rnd() * 3.2).toFixed(2), lo = (0.18 + rnd() * 0.2).toFixed(2);
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" fill="#dce9ff" opacity="${lo}"><animate attributeName="opacity" values="${lo};.9;${lo}" dur="${dur}s" begin="${delay}s" repeatCount="indefinite"/></circle>`;
  }
  return out;
}

export function renderGlobeCard() {
  const cx = 463, cy = 151, r = 90;
  // Seven project beacons clustered over East Asia plus faint light arcs from HQ (Guangzhou).
  const beacons = [
    [489, 112, "#f5b85c", "北京"], [505, 126, "#6fb7ff", "上海"], [487, 128, "#e17b4a", "成都"],
    [496, 145, "#9dd5a3", "武汉"], [521, 148, "#ff8f7a", "杭州"], [476, 156, "#d98fff", "深圳"],
    [501, 166, "#ffe1a8", "广州"]
  ];
  const arcs = [[501, 166, 489, 112], [501, 166, 505, 126], [501, 166, 487, 128], [501, 166, 496, 145], [501, 166, 521, 148], [501, 166, 476, 156]]
    .map(([x1, y1, x2, y2], i) => `<path d="M ${x1} ${y1} Q ${((x1 + x2) / 2 + 6).toFixed(1)} ${((y1 + y2) / 2 - 16).toFixed(1)} ${x2} ${y2}" fill="none" stroke="${beacons[i + 1][2]}" stroke-opacity=".55" stroke-width="1" stroke-dasharray="3 4"><animate attributeName="stroke-dashoffset" values="0;-28" dur="${(2.4 + i * 0.35).toFixed(2)}s" repeatCount="indefinite"/></path>`).join("");
  const dots = beacons.map(([x, y, color, name], i) =>
    `<g><circle cx="${x}" cy="${y}" r="9" fill="${color}" opacity=".25"><animate attributeName="r" values="4;16;4" dur="${(2.4 + i * 0.22).toFixed(2)}s" begin="${(i * 0.3).toFixed(2)}s" repeatCount="indefinite"/><animate attributeName="opacity" values=".55;0;.55" dur="${(2.4 + i * 0.22).toFixed(2)}s" begin="${(i * 0.3).toFixed(2)}s" repeatCount="indefinite"/></circle><circle cx="${x}" cy="${y}" r="3" fill="${color}"/><circle cx="${x}" cy="${y}" r="1.2" fill="#fff"/></g>`).join("");
  // Soft procedural continents on a clipped sphere (stylised map, Asia facing camera).
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">3D 地球仪 — 七座城市，四图层 4K 实景物理地球</title>
<desc id="d">一颗可以亲手转动的 4K 实景物理 3D 地球仪，支持昼夜实景、山川地貌、星轨航线与大气风场四图层，12×+ 城市缩放、右键低空俯瞰与地表坐标探测。</desc>
<defs>
 <radialGradient id="sky" cx=".68" cy=".42" r=".85"><stop stop-color="#13223c"/><stop offset=".55" stop-color="#0a1528"/><stop offset="1" stop-color="#050a16"/></radialGradient>
 <radialGradient id="ocean" cx=".38" cy=".34" r=".78"><stop stop-color="#3f93d6"/><stop offset=".5" stop-color="#1b5a9c"/><stop offset="1" stop-color="#0a2448"/></radialGradient>
 <radialGradient id="shade" cx=".36" cy=".32" r=".8"><stop stop-color="#fff" stop-opacity=".18"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
 <radialGradient id="halo"><stop stop-color="#6fb7ff" stop-opacity=".55"/><stop offset=".55" stop-color="#4f8fe0" stop-opacity=".16"/><stop offset="1" stop-color="#4f8fe0" stop-opacity="0"/></radialGradient>
 <linearGradient id="land" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#63a887"/><stop offset="1" stop-color="#2f7a62"/></linearGradient>
 <linearGradient id="cta" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#d46a4e"/><stop offset="1" stop-color="#e89368"/></linearGradient>
 <clipPath id="sphere"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>
 <clipPath id="frame"><rect width="${W}" height="${H}" rx="22"/></clipPath>
</defs>
<g clip-path="url(#frame)">
 <rect width="${W}" height="${H}" fill="url(#sky)"/>
 <ellipse cx="${cx - 40}" cy="${cy + 20}" rx="180" ry="150" fill="#2c5fa8" opacity=".16"/>
 <ellipse cx="${cx + 90}" cy="${cy - 80}" rx="120" ry="90" fill="#c56a45" opacity=".1"/>
 ${stars(11, 40, 360)}
 <circle cx="${cx}" cy="${cy}" r="138" fill="url(#halo)" opacity=".8"><animate attributeName="opacity" values=".55;.9;.55" dur="5.5s" repeatCount="indefinite"/></circle>
 <!-- orbit rings + satellites -->
 <g transform="rotate(-18 ${cx} ${cy})">
  <ellipse cx="${cx}" cy="${cy}" rx="132" ry="32" fill="none" stroke="#f5b85c" stroke-opacity=".55" stroke-width="1.2" stroke-dasharray="4 7"><animate attributeName="stroke-dashoffset" values="0;-110" dur="9s" repeatCount="indefinite"/></ellipse>
  <ellipse cx="${cx}" cy="${cy}" rx="112" ry="22" fill="none" stroke="#6fb7ff" stroke-opacity=".4" stroke-width="1" stroke-dasharray="2 6"><animate attributeName="stroke-dashoffset" values="0;96" dur="11s" repeatCount="indefinite"/></ellipse>
  <g><animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="16s" repeatCount="indefinite"/><circle cx="${cx + 132}" cy="${cy}" r="3.2" fill="#f5b85c"/><circle cx="${cx + 132}" cy="${cy}" r="7" fill="#f5b85c" opacity=".28"/></g>
  <g><animateTransform attributeName="transform" type="rotate" from="360 ${cx} ${cy}" to="0 ${cx} ${cy}" dur="12s" repeatCount="indefinite"/><circle cx="${cx - 112}" cy="${cy}" r="2.4" fill="#9fd1ff"/></g>
 </g>
 <!-- globe -->
 <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#ocean)"/>
 <g clip-path="url(#sphere)">
  <path d="M ${cx - 70} ${cy - 56} Q ${cx - 22} ${cy - 82} ${cx + 34} ${cy - 62} Q ${cx + 70} ${cy - 44} ${cx + 74} ${cy - 12} Q ${cx + 52} ${cy - 4} ${cx + 34} ${cy + 8} Q ${cx + 22} ${cy + 24} ${cx + 10} ${cy + 36} Q ${cx - 8} ${cy + 28} ${cx - 18} ${cy + 6} Q ${cx - 48} ${cy + 2} ${cx - 64} ${cy - 18} Z" fill="url(#land)"/>
  <path d="M ${cx + 8} ${cy + 34} Q ${cx + 28} ${cy + 30} ${cx + 40} ${cy + 44} Q ${cx + 30} ${cy + 62} ${cx + 12} ${cy + 58} Q ${cx + 2} ${cy + 46} ${cx + 8} ${cy + 34} Z" fill="#3f8a6b"/>
  <path d="M ${cx - 60} ${cy + 22} Q ${cx - 30} ${cy + 18} ${cx - 16} ${cy + 40} Q ${cx - 34} ${cy + 64} ${cx - 58} ${cy + 55} Q ${cx - 74} ${cy + 38} ${cx - 60} ${cy + 22} Z" fill="#4b8f66" opacity=".8"/>
  <path d="M ${cx - 20} ${cy - 92} Q ${cx + 22} ${cy - 6} ${cx - 28} ${cy + 92}" fill="none" stroke="#ffad66" stroke-opacity=".55" stroke-width="10"/>
  <path d="M ${cx - 20} ${cy - 92} Q ${cx + 22} ${cy - 6} ${cx - 28} ${cy + 92} L ${cx - 95} ${cy + 92} L ${cx - 95} ${cy - 92} Z" fill="#061224" opacity=".48"/>
  <g stroke="#d6ecff" stroke-opacity=".16" fill="none" stroke-width=".9">
   <ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="26"/><ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="58"/><ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="82"/>
   <ellipse cx="${cx}" cy="${cy}" rx="28" ry="${r}"/><ellipse cx="${cx}" cy="${cy}" rx="60" ry="${r}"/>
  </g>
  ${arcs}
  ${dots}
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#shade)"/>
 </g>
 <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#8ec9ff" stroke-opacity=".85" stroke-width="1.8"/>
 <circle cx="${cx}" cy="${cy}" r="${r + 7}" fill="none" stroke="#6fb7ff" stroke-opacity=".22" stroke-width="3"/>
 <!-- copy block -->
 <text x="36" y="52" fill="#6fb7ff" font-family="${MONO}" font-size="10" letter-spacing="2.4">HONGMAPLE · 3D GLOBE</text>
 <text x="36" y="94" fill="#fff6e8" font-family="${SERIF}" font-size="40" font-weight="700">3D 地球仪</text>
 <text x="36" y="124" fill="#d9e7ff" font-family="${SANS}" font-size="12.5">七座城市 · 昼夜 / 山川 / 星轨 / 风场四图层</text>
 <text x="36" y="148" fill="#9fb0c8" font-family="${SANS}" font-size="11">360° 自由手转 · 12×+ 城市缩放 · 右键低空俯瞰</text>
 <rect x="36" y="176" width="180" height="36" rx="18" fill="url(#cta)"/>
 <text x="126" y="199" text-anchor="middle" fill="#fff" font-family="${SANS}" font-size="12" font-weight="700" letter-spacing=".5">点击进入 3D 地球仪 →</text>
 <text x="36" y="240" fill="#7f8ca0" font-family="${MONO}" font-size="9" letter-spacing="1.2">4K RELIEF · 4 LAYERS · 12×+ ZOOM · PROBE</text>
 <text x="${cx}" y="278" text-anchor="middle" fill="#9fc6ef" font-family="${MONO}" font-size="9" letter-spacing="1.2"><animate attributeName="opacity" values=".45;1;.45" dur="2.6s" repeatCount="indefinite"/>拖拽 · 12×+ 缩放 · 右键俯瞰 · 坐标探测</text>
</g>
<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="21.5" fill="none" stroke="#ffffff" stroke-opacity=".14" stroke-width="1.5"/>
</svg>`;
}

export function renderVoiceCard() {
  const chapters = [
    ["01", "2026 年度总结", "把想做的事，做成上线的事", "#e59a78"],
    ["02", "2027 年展望", "下一章，从今夜起笔", "#f5b85c"],
    ["03", "做过的项目", "它们各自解决什么问题", "#9dd5a3"]
  ];
  const rows = chapters.map(([no, title, sub, color], i) => {
    const y = 120 + i * 40;
    return `<g>
 <rect x="36" y="${y}" width="344" height="34" rx="10" fill="#ffffff" fill-opacity=".055" stroke="#ffffff" stroke-opacity=".12"/>
 <rect x="36" y="${y + 8}" width="3" height="18" rx="1.5" fill="${color}"/>
 <text x="52" y="${y + 21}" fill="${color}" font-family="${MONO}" font-size="10" letter-spacing="1.4">${no}</text>
 <text x="80" y="${y + 16}" fill="#fff4e6" font-family="${SANS}" font-size="12" font-weight="700">${esc(title)}</text>
 <text x="80" y="${y + 28}" fill="#a79e94" font-family="${SANS}" font-size="9.5">${esc(sub)}</text>
 <g opacity=".55"><rect x="346" y="${y + 12}" width="3" height="10" rx="1.5" fill="${color}"><animate attributeName="height" values="4;14;7;12;4" dur="${(0.9 + i * 0.15).toFixed(2)}s" repeatCount="indefinite"/></rect><rect x="352" y="${y + 12}" width="3" height="10" rx="1.5" fill="${color}"><animate attributeName="height" values="12;5;14;6;12" dur="${(1.05 + i * 0.12).toFixed(2)}s" repeatCount="indefinite"/></rect><rect x="358" y="${y + 12}" width="3" height="10" rx="1.5" fill="${color}"><animate attributeName="height" values="7;13;5;11;7" dur="${(0.85 + i * 0.18).toFixed(2)}s" repeatCount="indefinite"/></rect></g>
</g>`;
  }).join("");
  // Equalizer bars around the orb (22 bars, mirrored heights).
  const bars = Array.from({ length: 22 }, (_, i) => {
    const x = 404 + i * 8.8;
    const dur = (0.72 + (i % 5) * 0.13).toFixed(2);
    const lo = 0.22 + ((i * 7) % 5) * 0.08;
    return `<g transform="translate(${x.toFixed(1)} 232)"><rect x="0" y="-30" width="4" height="30" rx="2" fill="url(#barg)"><animateTransform attributeName="transform" type="scale" values="1 ${lo.toFixed(2)};1 1;1 ${(lo + 0.35).toFixed(2)};1 .8;1 ${lo.toFixed(2)}" dur="${dur}s" begin="${(i * 0.07).toFixed(2)}s" repeatCount="indefinite"/></rect></g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="t d">
<title id="t">语音导览 — 听鸿枫讲一讲：2026 年度总结、2027 年展望与做过的项目</title>
<desc id="d">进入 3D 世界后点击顶栏的语音导览，浏览器本地朗读三章内容：2026 年度总结、2027 年展望、做过的项目及作用。</desc>
<defs>
 <radialGradient id="bg" cx=".72" cy=".38" r=".9"><stop stop-color="#2a1c16"/><stop offset=".55" stop-color="#181210"/><stop offset="1" stop-color="#0d0b0a"/></radialGradient>
 <radialGradient id="orb"><stop stop-color="#ffd9b0"/><stop offset=".45" stop-color="#e17b4a"/><stop offset="1" stop-color="#8d3c26"/></radialGradient>
 <radialGradient id="glow"><stop stop-color="#e17b4a" stop-opacity=".5"/><stop offset="1" stop-color="#e17b4a" stop-opacity="0"/></radialGradient>
 <linearGradient id="cta" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#d46a4e"/><stop offset="1" stop-color="#f0a06b"/></linearGradient>
 <linearGradient id="barg" x1="0" y1="1" x2="0" y2="0"><stop stop-color="#b5523a"/><stop offset="1" stop-color="#ffd08a"/></linearGradient>
 <clipPath id="frame"><rect width="${W}" height="${H}" rx="22"/></clipPath>
</defs>
<g clip-path="url(#frame)">
 <rect width="${W}" height="${H}" fill="url(#bg)"/>
 <ellipse cx="512" cy="118" rx="170" ry="130" fill="url(#glow)" opacity=".5">
  <animate attributeName="opacity" values=".35;.7;.35" dur="4.6s" repeatCount="indefinite"/>
 </ellipse>
 ${stars(23, 18, 380)}
 <!-- copy block -->
 <text x="36" y="52" fill="#e59a78" font-family="${MONO}" font-size="10" letter-spacing="2.4">VOICE GUIDE · 语音导览</text>
 <text x="36" y="92" fill="#fff6ea" font-family="${SERIF}" font-size="38" font-weight="700">听鸿枫讲一讲</text>
 <text x="36" y="114" fill="#c9b9ac" font-family="${SANS}" font-size="11.5">2026 年度总结 · 2027 年展望 · 做过的项目</text>
 ${rows}
 <text x="36" y="274" fill="#8e8580" font-family="${SANS}" font-size="9.5">浏览器本地语音合成 · 中英双语 · 进入后点顶栏「语音导览」</text>
 <!-- voice orb -->
 <g>
  <circle cx="512" cy="132" r="34" fill="none" stroke="#e59a78" stroke-opacity=".5" stroke-width="1.5"><animate attributeName="r" values="34;66;34" dur="3.2s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values=".6;0;.6" dur="3.2s" repeatCount="indefinite"/></circle>
  <circle cx="512" cy="132" r="34" fill="none" stroke="#f5b85c" stroke-opacity=".4" stroke-width="1.2"><animate attributeName="r" values="34;54;34" dur="3.2s" begin=".9s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" values=".5;0;.5" dur="3.2s" begin=".9s" repeatCount="indefinite"/></circle>
  <circle cx="512" cy="132" r="34" fill="url(#orb)"/>
  <circle cx="512" cy="132" r="31" fill="none" stroke="#fff" stroke-opacity=".3"/>
  <path d="M 503 118 L 527 132 L 503 146 Z" fill="#fff7ec"/>
  <text x="512" y="190" text-anchor="middle" fill="#f5b85c" font-family="${MONO}" font-size="9" letter-spacing="1.6"><animate attributeName="opacity" values=".45;1;.45" dur="1.8s" repeatCount="indefinite"/>ON AIR</text>
 </g>
 <g>${bars}</g>
 <g>
  <rect x="452" y="250" width="120" height="30" rx="15" fill="url(#cta)"/>
  <text x="512" y="269" text-anchor="middle" fill="#fff" font-family="${SANS}" font-size="11" font-weight="700">点击进入体验 →</text>
 </g>
</g>
<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="21.5" fill="none" stroke="#ffffff" stroke-opacity=".14" stroke-width="1.5"/>
</svg>`;
}

async function main() {
  await mkdir(dirname(OUT_GLOBE), { recursive: true });
  await writeFile(OUT_GLOBE, renderGlobeCard(), "utf8");
  await writeFile(OUT_VOICE, renderVoiceCard(), "utf8");
  console.log("Wrote assets/stage-globe.svg and assets/stage-voice.svg");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
