// Animated "works constellation" map for the profile README.
// GitHub strips <script> from READMEs, so interactivity is expressed as:
//   · a self-contained animated SVG (orbiting comets, twinkling stars, marching orbit lines)
//   · wrapped in a link that opens the real drag-to-orbit 3D star map on GitHub Pages
//
//   node scripts/star-map.mjs  →  assets/star-map.svg (1200×420)
//
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { WORKS, ONLINE_WORKS } from "../experience/works-data.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUTPUT = resolve(ROOT, "assets/star-map.svg");
export const WORKS_URL = "https://hongmaple0820.github.io/hongmaple0820/?theme=works&lang=zh";
const SANS = "'Noto Sans SC','PingFang SC','Microsoft YaHei',Arial,sans-serif";
const MONO = "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace";
const SERIF = "'Noto Serif SC','Source Han Serif SC','Songti SC',SimSun,Georgia,serif";
const esc = s => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const hex = n => "#" + n.toString(16).padStart(6, "0");

const W = 1200, H = 420, CX = 620, CY = 226, RX = 370, RY = 96;

function starPoints() {
  return WORKS.map((w, i) => {
    const a = (i / WORKS.length) * Math.PI * 2 - Math.PI / 2;
    return { work: w, i, x: CX + Math.cos(a) * RX, y: CY + Math.sin(a) * RY, a, color: hex(w.accent) };
  });
}

function labelPos(p) {
  // Push labels outward from the ellipse so they never cover neighbouring stars.
  const side = Math.cos(p.a);
  const anchor = Math.abs(side) < 0.28 ? "middle" : side > 0 ? "start" : "end";
  const dx = Math.abs(side) < 0.28 ? 0 : side > 0 ? 22 : -22;
  const dy = p.y < CY - 20 ? -30 : p.y > CY + 20 ? 46 : 4;
  return { anchor, x: p.x + dx, y: p.y + dy };
}

export function renderStarMap(works = WORKS) {
  const pts = starPoints();
  const ring = pts.map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ");
  const backRing = pts.slice().reverse().map(p => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ");
  const lines = pts.map((p, i) => {
    const n = pts[(i + 1) % pts.length];
    return `<line class="dash" style="--d:${i * 0.45}s" x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${n.x.toFixed(1)}" y2="${n.y.toFixed(1)}" stroke="${p.color}" stroke-opacity=".42" stroke-width="1.3" stroke-dasharray="5 7"/>`;
  }).join("");
  const outerDots = ONLINE_WORKS.map((w, i) => {
    const a = (i / ONLINE_WORKS.length) * Math.PI * 2 + 0.35;
    const x = CX + Math.cos(a) * (RX + 96);
    const y = CY + Math.sin(a) * (RY + 42);
    const c = hex(w.accent);
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle r="7" fill="${c}" opacity=".22"/><circle r="2.8" fill="${c}"/></g>`;
  }).join("");
  const spokes = pts.map(p => `<path d="M ${CX} ${CY} Q ${((CX + p.x) / 2 + (p.y - CY) * 0.22).toFixed(1)} ${((CY + p.y) / 2).toFixed(1)} ${p.x.toFixed(1)} ${p.y.toFixed(1)}" fill="none" stroke="${p.color}" stroke-opacity=".18" stroke-width="1"/>`).join("");
  const stars = pts.map((p, i) => {
    const lp = labelPos(p), s = i === 0 ? 1.15 : 1;
    return `<g transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})">
 <circle class="halo" style="--d:${(i * 0.5).toFixed(1)}s" r="${(34 * s).toFixed(1)}" fill="url(#starGlow)" opacity=".85"/>
 <g class="tw" style="--d:${(i * 0.42).toFixed(1)}s">
  <circle r="${(13 * s).toFixed(1)}" fill="none" stroke="${p.color}" stroke-opacity=".55" stroke-width="1.4"/>
  <path d="M0 ${(-10 * s).toFixed(1)} L${(3 * s).toFixed(1)} ${(-3 * s).toFixed(1)} L${(10 * s).toFixed(1)} 0 L${(3 * s).toFixed(1)} ${(3 * s).toFixed(1)} L0 ${(10 * s).toFixed(1)} L${(-3 * s).toFixed(1)} ${(3 * s).toFixed(1)} L${(-10 * s).toFixed(1)} 0 L${(-3 * s).toFixed(1)} ${(-3 * s).toFixed(1)} Z" fill="${p.color}"/>
  <circle r="${(4 * s).toFixed(1)}" fill="#fff" fill-opacity=".9"/>
 </g>
</g>
<g transform="translate(${lp.x.toFixed(1)} ${lp.y.toFixed(1)})" text-anchor="${lp.anchor}">
 <text y="0" fill="#fff6e8" font-family="${SANS}" font-size="15" font-weight="700">${esc(p.work.name)}</text>
 <text y="18" fill="${p.color}" font-family="${SANS}" font-size="10.5" opacity=".92">${esc(p.work.taglineZh)}</text>
</g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="title desc">
<title id="title">鸿枫作品星图 — 七颗星，同一片星轨：${esc(works.map(w => w.name).join("、"))}</title>
<desc id="desc">${esc(works.map(w => w.name + "：" + w.taglineZh).join("；"))}。点击进入可拖拽旋转的 3D 作品星图。</desc>
<defs>
 <radialGradient id="sky" cx=".5" cy=".48" r=".75"><stop stop-color="#17233a"/><stop offset=".55" stop-color="#0d1526"/><stop offset="1" stop-color="#070b14"/></radialGradient>
 <radialGradient id="neb1"><stop stop-color="#3d6fb8" stop-opacity=".34"/><stop offset="1" stop-color="#3d6fb8" stop-opacity="0"/></radialGradient>
 <radialGradient id="neb2"><stop stop-color="#c56a45" stop-opacity=".24"/><stop offset="1" stop-color="#c56a45" stop-opacity="0"/></radialGradient>
 <radialGradient id="neb3"><stop stop-color="#8a6ad4" stop-opacity=".22"/><stop offset="1" stop-color="#8a6ad4" stop-opacity="0"/></radialGradient>
 <radialGradient id="core"><stop stop-color="#fff7e6" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd48a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd48a" stop-opacity="0"/></radialGradient>
 <radialGradient id="starGlow"><stop stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <linearGradient id="trail" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></linearGradient>
 <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity=".04"/></linearGradient>
 <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
 <clipPath id="frame"><rect width="${W}" height="${H}" rx="24"/></clipPath>
 <path id="orbitA" d="M ${CX - RX} ${CY} A ${RX} ${RY} 0 1 1 ${CX + RX} ${CY} A ${RX} ${RY} 0 1 1 ${CX - RX} ${CY} Z"/>
 <path id="orbitB" d="M ${CX - RX * 0.72} ${CY} A ${RX * 0.72} ${RY * 0.72} 0 1 1 ${CX + RX * 0.72} ${CY} A ${RX * 0.72} ${RY * 0.72} 0 1 1 ${CX - RX * 0.72} ${CY} Z"/>
</defs>
<style>
 .tw{transform-box:fill-box;transform-origin:center;animation:tw 2.8s ease-in-out infinite;animation-delay:var(--d,0s)}@keyframes tw{0%,100%{opacity:.62;transform:scale(.92)}50%{opacity:1;transform:scale(1.1)}}
 .halo{transform-box:fill-box;transform-origin:center;animation:halo 3.6s ease-in-out infinite;animation-delay:var(--d,0s)}@keyframes halo{0%,100%{opacity:.45;transform:scale(.82)}50%{opacity:.95;transform:scale(1.18)}}
 .dash{animation:dash 5s linear infinite;animation-delay:var(--d,0s)}@keyframes dash{to{stroke-dashoffset:-48}}
 .orbit{animation:orbit 28s linear infinite}@keyframes orbit{to{transform:rotate(360deg)}}
 .pulse{animation:pulse 3.2s ease-in-out infinite}@keyframes pulse{0%,100%{opacity:.55}50%{opacity:1}}
 .shoot{animation:shoot 6.5s ease-in infinite}@keyframes shoot{0%,62%{opacity:0;transform:translate(-120px,-60px)}68%{opacity:1}84%{opacity:0;transform:translate(240px,120px)}100%{opacity:0}}
 .blink{animation:blink 4.8s ease-in-out infinite}@keyframes blink{0%,100%{opacity:.55}50%{opacity:1}}
 @media(prefers-reduced-motion:reduce){.tw,.halo,.dash,.orbit,.pulse,.shoot,.blink{animation:none}}
</style>
<rect width="${W}" height="${H}" rx="24" fill="url(#sky)"/>
<g clip-path="url(#frame)">
 <ellipse cx="250" cy="120" rx="330" ry="190" fill="url(#neb1)"/>
 <ellipse cx="980" cy="300" rx="300" ry="190" fill="url(#neb2)"/>
 <ellipse cx="760" cy="70" rx="230" ry="130" fill="url(#neb3)"/>
 <g fill="#fff">${Array.from({ length: 64 }, (_, i) => `<circle class="blink" style="animation-delay:${((i % 9) * 0.55).toFixed(2)}s" cx="${(i * 197 + 37) % 1180 + 10}" cy="${(i * 83 + 23) % 400 + 8}" r="${((i % 3) * 0.35 + 0.55).toFixed(2)}" opacity="${(0.25 + (i % 5) * 0.12).toFixed(2)}"/>`).join("")}</g>
 <g class="shoot"><path d="M-70 0 H0" stroke="url(#trail)" stroke-width="2.2" stroke-linecap="round"/><circle r="2.6" fill="#fff"/></g>
 <ellipse cx="${CX}" cy="${CY}" rx="${RX + 96}" ry="${RY + 42}" fill="none" stroke="#ffd48a" stroke-opacity=".14" stroke-width="1.1" stroke-dasharray="3 10"/>
 ${outerDots}
 <ellipse cx="${CX}" cy="${CY}" rx="${RX + 34}" ry="${RY + 28}" fill="none" stroke="#8fb4ff" stroke-opacity=".12" stroke-width="1"/>
 <ellipse cx="${CX}" cy="${CY}" rx="${RX}" ry="${RY}" fill="none" stroke="#dfe9ff" stroke-opacity=".22" stroke-width="1.4" stroke-dasharray="2 9"/>
 <ellipse cx="${CX}" cy="${CY}" rx="${RX * 0.72}" ry="${RY * 0.72}" fill="none" stroke="#ffd48a" stroke-opacity=".2" stroke-width="1.2"/>
 <ellipse cx="${CX}" cy="${CY}" rx="${RX * 0.72}" ry="${RY * 0.72}" fill="none" stroke="#ffd48a" stroke-opacity=".55" stroke-width="1.6" stroke-dasharray="14 240" transform="rotate(18 ${CX} ${CY})"><animateTransform attributeName="transform" type="rotate" from="0 ${CX} ${CY}" to="360 ${CX} ${CY}" dur="14s" repeatCount="indefinite"/></ellipse>
 <ellipse cx="${CX}" cy="${CY}" rx="${RX}" ry="${RY}" fill="none" stroke="#9fc4ff" stroke-opacity=".7" stroke-width="1.8" stroke-dasharray="10 320"><animateTransform attributeName="transform" type="rotate" from="360 ${CX} ${CY}" to="0 ${CX} ${CY}" dur="20s" repeatCount="indefinite"/></ellipse>
 ${spokes}
 <polygon points="${ring}" fill="none" stroke="#dfe9ff" stroke-opacity=".12" stroke-width="1"/>
 <polygon points="${backRing}" fill="none" stroke="#dfe9ff" stroke-opacity=".07" stroke-width="1"/>
 ${lines}
 <circle cx="${CX}" cy="${CY}" r="74" fill="url(#core)"/>
 <g class="pulse"><circle cx="${CX}" cy="${CY}" r="38" fill="none" stroke="#ffe2a8" stroke-opacity=".55" stroke-width="1.5" stroke-dasharray="4 6"/></g>
 <circle cx="${CX}" cy="${CY}" r="14" fill="#fff6e3"/>
 <circle cx="${CX}" cy="${CY}" r="22" fill="none" stroke="#ffd48a" stroke-opacity=".7" stroke-width="2"/>
 <text x="${CX}" y="${CY + 54}" text-anchor="middle" fill="#ffe6b8" font-family="${MONO}" font-size="10" letter-spacing="2.6">HONGMAPLE · 14 WORKS</text>
 ${stars}
 <g transform="translate(36 34)">
  <circle cx="6" cy="6" r="5" fill="none" stroke="#e17b4a" stroke-width="2"/>
  <text x="20" y="10" fill="#e17b4a" font-family="${MONO}" font-size="9.6" letter-spacing="2.4">WORKS CONSTELLATION</text>
  <text x="0" y="48" fill="#fff6e8" font-family="${SERIF}" font-size="30" font-weight="600">作品星图 · 七颗星，同一片星轨</text>
  <text x="0" y="72" fill="#a6b3c4" font-family="${SANS}" font-size="12.5">每一颗星，都是一件真实上线并被持续维护的作品</text>
 </g>
 <g transform="translate(872 34)">
  <rect width="292" height="40" rx="20" fill="url(#glass)" stroke="#e17b4a" stroke-opacity=".55"/>
  <text x="24" y="25" fill="#fff3dc" font-family="${SANS}" font-size="13" letter-spacing="1">点击进入可拖拽的 3D 星图 <tspan font-family="${MONO}" font-size="10.5" fill="#f5b85c">DRAG ↗</tspan></text>
 </g>
 <text x="36" y="392" fill="#8b98aa" font-family="${MONO}" font-size="9.6" letter-spacing="1.8">拖拽旋转 · 滚轮缩放 · 点击星星打开作品故事 · 支持中英双语</text>
</g>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="23" fill="none" stroke="#fff" stroke-opacity=".16"/>
</svg>`;
}

async function main() {
  await mkdir(dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, renderStarMap(WORKS), "utf8");
  console.log(`Rendered works constellation → assets/star-map.svg (${WORKS.length} stars)`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(err => { console.error(err); process.exit(1); });
}
