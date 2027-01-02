// Generates dark & light adaptive Editorial Studio banners for GitHub Profile README:
//   · assets/profile-banner-dark.svg   (Obsidian Slate #0B0F17 + Maple Red #C85E43)
//   · assets/profile-banner-light.svg  (Warm Paper #F7F5F0 + Deep Maple #B74735)
// Zero external fonts, zero scripts, crisp vector rendering on GitHub Camo proxy.

import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DARK = resolve(ROOT, "assets/profile-banner-dark.svg");
const OUT_LIGHT = resolve(ROOT, "assets/profile-banner-light.svg");

const SANS = "'Noto Sans SC','PingFang SC','Microsoft YaHei',system-ui,sans-serif";
const SERIF = "'Noto Serif SC','Source Han Serif SC','Songti SC',Georgia,serif";
const MONO = "'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace";

export function renderProfileBanner(mode = "dark") {
  const dark = mode !== "light";
  const pal = dark
    ? {
        bg0: "#0b0f17",
        bg1: "#111827",
        border: "#263246",
        ink: "#f1f5f9",
        sub: "#94a3b8",
        muted: "#64748b",
        accent: "#c85e43",
        accentGlow: "#e88b68",
        globeFill: "#13223b",
        globeLine: "#7cc8ff",
        pillBg: "#162033",
        pillBorder: "#2b3b55",
        pillInk: "#cbd5e1",
        dot: "#34d399"
      }
    : {
        bg0: "#f7f5f0",
        bg1: "#eee9df",
        border: "#d8d0c3",
        ink: "#141923",
        sub: "#475569",
        muted: "#64748b",
        accent: "#b74735",
        accentGlow: "#d96b4f",
        globeFill: "#e4ebf5",
        globeLine: "#3b6ea5",
        pillBg: "#fffdf9",
        pillBorder: "#d6cec0",
        pillInk: "#334155",
        dot: "#059669"
      };

  const uid = dark ? "d" : "l";
  const title = dark
    ? "鸿枫 · HongMaple Studio — 个人数字工作室与技术博客（深色版）"
    : "鸿枫 · HongMaple Studio — 个人数字工作室与技术博客（浅色版）";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="300" viewBox="0 0 1200 300" role="img" aria-labelledby="t-${uid} d-${uid}">
  <title id="t-${uid}">${title}</title>
  <desc id="d-${uid}">Editorial Studio adaptive profile banner for HongMaple featuring 4K 3D Globe wireline motif, personal studio links, and open-source focus.</desc>
  <defs>
    <linearGradient id="bg-${uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${pal.bg0}"/>
      <stop offset="100%" stop-color="${pal.bg1}"/>
    </linearGradient>
    <radialGradient id="aura-${uid}" cx="0.82" cy="0.46" r="0.42">
      <stop offset="0%" stop-color="${pal.accent}" stop-opacity="${dark ? "0.22" : "0.12"}"/>
      <stop offset="100%" stop-color="${pal.accent}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="sky-${uid}" cx="0.82" cy="0.5" r="0.34">
      <stop offset="0%" stop-color="${pal.globeLine}" stop-opacity="${dark ? "0.24" : "0.16"}"/>
      <stop offset="100%" stop-color="${pal.globeLine}" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="clip-${uid}"><rect width="1200" height="300" rx="22"/></clipPath>
    <clipPath id="globe-clip-${uid}"><circle cx="965" cy="150" r="106"/></clipPath>
  </defs>

  <g clip-path="url(#clip-${uid})">
    <rect width="1200" height="300" fill="url(#bg-${uid})"/>
    <rect width="1200" height="300" fill="url(#aura-${uid})"/>
    <rect width="1200" height="300" fill="url(#sky-${uid})"/>

    <!-- Subtle editorial grid hairlines -->
    <g stroke="${pal.border}" stroke-opacity="${dark ? "0.35" : "0.45"}" stroke-width="1">
      <line x1="64" y1="0" x2="64" y2="300"/>
      <line x1="760" y1="0" x2="760" y2="300"/>
      <line x1="0" y1="246" x2="1200" y2="246"/>
    </g>

    <!-- Left Editorial Identity -->
    <g transform="translate(88 54)">
      <rect x="0" y="0" width="38" height="38" rx="10" fill="${pal.accent}"/>
      <text x="19" y="26" text-anchor="middle" fill="#faf8f5" font-family="${SERIF}" font-size="22" font-weight="700">H</text>

      <circle cx="58" cy="19" r="3.5" fill="${pal.dot}"/>
      <text x="70" y="23" fill="${pal.muted}" font-family="${MONO}" font-size="12" letter-spacing="2.2">HONGMAPLE STUDIO · EDITORIAL V8</text>

      <text x="0" y="96" fill="${pal.ink}" font-family="${SERIF}" font-size="42" font-weight="700" letter-spacing="-0.5">鸿枫 · HongMaple</text>
      <text x="0" y="132" fill="${pal.sub}" font-family="${SANS}" font-size="17">把工程做成作品，让想法在光里留下来。</text>
      <text x="0" y="160" fill="${pal.muted}" font-family="${MONO}" font-size="12.5" letter-spacing="0.4">AI Agent Governance · Local-First Workstations · 4K WebGL Earth · Technical Writing</text>
    </g>

    <!-- Bottom Studio Metadata Strip -->
    <g transform="translate(88 277)">
      <text x="0" y="0" fill="${pal.accent}" font-family="${MONO}" font-size="12" font-weight="600" letter-spacing="0.8">blog.hongmaple.top</text>
      <text x="172" y="0" fill="${pal.muted}" font-family="${MONO}" font-size="11.5">·  个人数字工作室与博客</text>
      <text x="380" y="0" fill="${pal.muted}" font-family="${MONO}" font-size="11.5">·  scale-os.hongmaple.top  开源社区主站</text>
    </g>

    <!-- Right Minimalist 3D Earth Wireline Motif -->
    <g>
      <circle cx="965" cy="150" r="106" fill="${pal.globeFill}" stroke="${pal.globeLine}" stroke-opacity="${dark ? "0.42" : "0.48"}" stroke-width="1.4"/>
      <g clip-path="url(#globe-clip-${uid})" fill="none" stroke="${pal.globeLine}" stroke-opacity="${dark ? "0.34" : "0.4"}" stroke-width="1">
        <ellipse cx="965" cy="150" rx="106" ry="34"/>
        <ellipse cx="965" cy="150" rx="106" ry="70"/>
        <ellipse cx="965" cy="150" rx="34" ry="106"/>
        <ellipse cx="965" cy="150" rx="70" ry="106"/>
        <line x1="859" y1="150" x2="1071" y2="150"/>
        <line x1="965" y1="44" x2="965" y2="256"/>
        <!-- Stylized East Asia + Eurasia contour hint -->
        <path d="M924 102 C944 92 986 94 1014 114 C1028 128 1022 152 1004 166 C982 178 954 176 938 162 C920 148 912 118 924 102 Z" fill="${pal.globeLine}" fill-opacity="${dark ? "0.14" : "0.16"}" stroke-opacity="0.5"/>
      </g>
      <!-- Tilted orbital ring -->
      <ellipse cx="965" cy="150" rx="142" ry="42" fill="none" stroke="${pal.accentGlow}" stroke-opacity="${dark ? "0.55" : "0.62"}" stroke-width="1.2" transform="rotate(-18 965 150)"/>
      <!-- Active UTC+8 Build Pulse Beacon -->
      <circle cx="988" cy="134" r="14" fill="none" stroke="${pal.accent}" stroke-opacity="0.5" stroke-width="1.2">
        <animate attributeName="r" values="6;18;6" dur="3.4s" repeatCount="indefinite"/>
        <animate attributeName="stroke-opacity" values="0.8;0.05;0.8" dur="3.4s" repeatCount="indefinite"/>
      </circle>
      <circle cx="988" cy="134" r="4.2" fill="${pal.accent}"/>
      <circle cx="944" cy="118" r="2.6" fill="${pal.globeLine}"/>
      <circle cx="1012" cy="158" r="2.6" fill="${pal.globeLine}"/>

      <!-- Pill badge under globe -->
      <g transform="translate(866 259)">
        <rect x="0" y="0" width="198" height="26" rx="13" fill="${pal.pillBg}" stroke="${pal.pillBorder}" stroke-width="1"/>
        <text x="99" y="17" text-anchor="middle" fill="${pal.pillInk}" font-family="${MONO}" font-size="10.5" letter-spacing="0.8">4K EARTH · 14-STAR ORBIT</text>
      </g>
    </g>
  </g>

  <rect x="0.75" y="0.75" width="1198.5" height="298.5" rx="21.25" fill="none" stroke="${pal.border}" stroke-width="1.5"/>
</svg>
`;
}

export async function generateProfileBanners() {
  await mkdir(resolve(ROOT, "assets"), { recursive: true });
  const darkSvg = renderProfileBanner("dark");
  const lightSvg = renderProfileBanner("light");
  await writeFile(OUT_DARK, darkSvg, "utf8");
  await writeFile(OUT_LIGHT, lightSvg, "utf8");
  return { darkSvg, lightSvg };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await generateProfileBanners();
  console.log("Generated assets/profile-banner-dark.svg and assets/profile-banner-light.svg");
}
