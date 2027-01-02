// Ultra-HD 4K Hand-Turned Physical Earth & Day/Night Globe ("鸿枫星球" v7).
// Inspired by MapleSky's Time Globe, NASA Blue Marble & CesiumJS multi-tier LOD:
//   · 4096×2048 procedural physical cartography (desktop) with bathymetric continental shelves,
//     organic terrain micro-grain, 11 biome relief patches, 15 mountain ranges with snow crests,
//     22 smooth spline rivers, 18 lakes, 32 national borders & 55 metropolitan hubs
//   · Dynamic Viewport-Centered HD Vector Detail Tile (1024×1024 desktop / 768×768 mobile)
//     re-rasterized on demand past 1.85× zoom with deterministic coastline/river refinement
//     so coastlines, rivers, borders & city footprints stay razor-sharp up to 24× zoom
//   · Real-time GLSL tangent-space relief hillshading + multi-octave ridged micro-relief,
//     analytical anti-aliased degree graticule, sunlit ocean/river glints & Rayleigh twilight
//   · Granular independent optics switches: lighting mode (daynight / daylight / night),
//     city lights, clouds, atmosphere glow, orbital rings/arcs, labels/beacons & borders/grid
//   · Four live layers: daynight (昼夜实景) · hdtopo (山川地貌) · orbits (星轨航线) · wind (大气风场)
//   · Extreme 1.0x -> 24.0x city-level zoom, ±85° polar-free 360° spin, horizon tilt, surface
//     coordinate probe ripple, 24h solar timelapse & cinematic 7-city Fly Tour.

import * as THREE from "three";
import {
  CONTINENTS,
  CITY_LIGHTS,
  BIOME_RELIEF_PATCHES,
  COUNTRY_BORDERS,
  WORLD_MOUNTAIN_RANGES,
  WORLD_RIVERS,
  WORLD_LAKES,
  TECTONIC_BOUNDARIES,
  WORLD_CITIES
} from "./globe-data.mjs";
import { WORKS } from "../data/works-data.mjs";

export const GLOBE_MIN_ZOOM = 1.0;
export const GLOBE_MAX_ZOOM = 24.0;

export const DEFAULT_GLOBE_OPTS = Object.freeze({
  lighting: "daynight", // "daynight" | "daylight" | "night"
  lights: true,
  clouds: true,
  atmosphere: true,
  orbits: true,
  labels: true,
  borders: true
});

export const GLOBE_CITIES = [
  { workId: "scale-engine", lat: 39.9, lon: 116.4, city: "北京", cityEn: "Beijing" },
  { workId: "memloom", lat: 30.27, lon: 120.15, city: "杭州", cityEn: "Hangzhou" },
  { workId: "maple-os", lat: 22.54, lon: 114.06, city: "深圳", cityEn: "Shenzhen" },
  { workId: "maple-skills", lat: 31.23, lon: 121.47, city: "上海", cityEn: "Shanghai" },
  { workId: "magpie-plugin-pack", lat: 30.57, lon: 104.07, city: "成都", cityEn: "Chengdu" },
  { workId: "dsh-plugin-pack", lat: 30.59, lon: 114.3, city: "武汉", cityEn: "Wuhan" },
  { workId: "maple-strike", lat: 23.13, lon: 113.26, city: "广州", cityEn: "Guangzhou" }
];

const METROPOLITAN_CORRIDORS = [
  [[39.9, 116.4], [39.08, 117.2], [38.04, 114.51]], // Jing-Jin-Ji
  [[31.23, 121.47], [31.30, 120.59], [32.06, 118.80]], // Yangtze Delta N
  [[31.23, 121.47], [30.27, 120.15], [29.87, 121.55]], // Yangtze Delta S
  [[23.13, 113.26], [22.54, 114.06], [22.32, 114.17]], // Greater Bay Area
  [[30.57, 104.07], [29.56, 106.55]], // Chengdu-Chongqing
  [[35.68, 139.69], [35.18, 136.91], [34.69, 135.50]], // Tokaido Japan
  [[51.51, -0.13], [48.86, 2.35], [50.85, 4.35], [52.37, 4.90]], // NW Europe
  [[40.71, -74.01], [39.95, -75.16], [38.90, -77.04], [42.36, -71.06]], // US Northeast
  [[37.77, -122.42], [34.05, -118.24]] // California
];

const BIOME_COLORS = {
  temperate: "#4fb484",
  tropical: "#35ae74",
  arid: "#d8b97e",
  boreal: "#5e9e8e",
  polar: "#eaf3fb"
};

const PATCH_STYLE = {
  plateau: { fill: "rgba(182, 148, 108, 0.72)", bump: "rgba(142, 0, 0, 0.92)" },
  desert: { fill: "rgba(226, 192, 128, 0.70)", bump: "rgba(92, 0, 0, 0.92)" },
  rainforest: { fill: "rgba(28, 134, 82, 0.72)", bump: "rgba(74, 0, 0, 0.92)" },
  taiga: { fill: "rgba(44, 104, 88, 0.62)", bump: "rgba(80, 0, 0, 0.92)" },
  steppe: { fill: "rgba(148, 174, 108, 0.52)", bump: "rgba(82, 0, 0, 0.92)" }
};

export function globeVec(lat, lon, r) {
  const phi = (90 - lat) * Math.PI / 180;
  const theta = (lon + 180) * Math.PI / 180;
  return new THREE.Vector3(
    -r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  );
}

// Inverse of globeVec: convert Earth object-space vector to geographic (lat, lon) in degrees.
export function vecToLatLon(v) {
  const n = v.clone().normalize();
  const lat = Math.asin(THREE.MathUtils.clamp(n.y, -1, 1)) * (180 / Math.PI);
  let theta = Math.atan2(n.z, -n.x);
  if (theta < 0) theta += Math.PI * 2;
  let lon = theta * (180 / Math.PI) - 180;
  if (lon > 180) lon -= 360;
  if (lon < -180) lon += 360;
  return { lat, lon };
}

// Real-time subsolar direction in Earth object space (supports optional solarOffsetHours for 24h timelapse).
export function computeSubsolarDir(now = new Date(), solarOffsetHours = 0) {
  const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600 + solarOffsetHours;
  const start = Date.UTC(now.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - start) / 86400000);
  const declinationDeg = 23.44 * Math.sin((2 * Math.PI / 365) * (dayOfYear - 81));
  const subLonDeg = (12 - utcHours) * 15;
  return globeVec(declinationDeg, subLonDeg, 1).normalize();
}

export function getGlobeAltitudeKm(zoom = 1) {
  const z = THREE.MathUtils.clamp(Number(zoom) || 1, GLOBE_MIN_ZOOM, GLOBE_MAX_ZOOM);
  return Math.max(160, Math.round(12200 / Math.pow(z, 1.48)));
}

export function findNearestPlace(lat, lon) {
  const toRad = d => (d * Math.PI) / 180;
  const haversine = (aLat, aLon, bLat, bLon) => {
    const dLat = toRad(bLat - aLat), dLon = toRad(bLon - aLon);
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(Math.max(0, 1 - s)));
  };
  let best = null, minKm = Infinity;
  for (const c of GLOBE_CITIES) {
    const d = haversine(lat, lon, c.lat, c.lon);
    if (d < minKm) { minKm = d; best = { name: c.city, nameEn: c.cityEn, km: Math.round(d), flagshipId: c.workId }; }
  }
  for (const c of WORLD_CITIES) {
    const d = haversine(lat, lon, c.lat, c.lon);
    if (d < minKm) { minKm = d; best = { name: c.name, nameEn: c.nameEn, km: Math.round(d), region: c.region, flagshipId: "" }; }
  }
  return best;
}

function drawSmoothPolyline(ctx, pts, W, H) {
  if (!pts || pts.length < 2) return;
  const xy = pts.map(([lon, lat]) => [(lon + 180) / 360 * W, (90 - lat) / 180 * H]);
  ctx.beginPath();
  ctx.moveTo(xy[0][0], xy[0][1]);
  for (let i = 1; i < xy.length - 1; i++) {
    const mx = (xy[i][0] + xy[i + 1][0]) * 0.5;
    const my = (xy[i][1] + xy[i + 1][1]) * 0.5;
    ctx.quadraticCurveTo(xy[i][0], xy[i][1], mx, my);
  }
  const last = xy[xy.length - 1];
  ctx.lineTo(last[0], last[1]);
}

// Deterministic Chaikin + subtle organic shoreline/river subdivision for ultra-crisp deep zooms.
function refineGeoPolyline(pts, closed = false, passes = 2, jitterScale = 0.032) {
  if (!pts || pts.length < 2) return pts || [];
  let cur = pts;
  for (let p = 0; p < passes; p++) {
    const next = [];
    const n = cur.length;
    const limit = closed ? n - 1 : n - 1;
    for (let i = 0; i < limit; i++) {
      const a = cur[i], b = cur[i + 1];
      if (!a || !b) continue;
      // Avoid subdividing antimeridian wrap jumps
      if (Math.abs(b[0] - a[0]) > 90) {
        next.push(a);
        continue;
      }
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      if (len < 0.04) {
        next.push(a);
        continue;
      }
      const qx = a[0] + dx * 0.25, qy = a[1] + dy * 0.25;
      const rx = a[0] + dx * 0.75, ry = a[1] + dy * 0.75;
      const seed = Math.sin((a[0] * 12.9898 + a[1] * 78.233 + p * 37.7) * 1.13) * 43758.5453;
      const h = (seed - Math.floor(seed)) - 0.5;
      const nx = -dy / len, ny = dx / len;
      const amp = Math.min(0.28, len * jitterScale) * h;
      if (i === 0 && !closed) next.push(a);
      next.push([qx + nx * amp, qy + ny * amp]);
      next.push([rx - nx * amp * 0.7, ry - ny * amp * 0.7]);
    }
    if (closed && next.length) next.push(next[0]);
    else if (!closed) next.push(cur[n - 1]);
    cur = next;
  }
  return cur;
}

const REFINED_CONTINENTS = CONTINENTS.map(c => ({ ...c, hdPts: refineGeoPolyline(c.pts, true, 2, 0.028) }));
const REFINED_RIVERS = WORLD_RIVERS.map(r => ({ ...r, hdPts: refineGeoPolyline(r.pts, false, 2, 0.038) }));
const REFINED_MOUNTAINS = WORLD_MOUNTAIN_RANGES.map(m => ({ ...m, hdPts: refineGeoPolyline(m.pts, false, 1, 0.022) }));
const REFINED_BORDERS = COUNTRY_BORDERS.map(b => refineGeoPolyline(b, false, 1, 0.015));

// Fast deterministic terrain micro-grain tile so close-ups feel organic and high-res.
function createTerrainGrainPattern(ctx) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 128;
  const tg = tile.getContext("2d");
  const img = tg.createImageData(128, 128);
  const d = img.data;
  let seed = 133791;
  const next = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < d.length; i += 4) {
    const n = next();
    const v = n > 0.5 ? 255 : 0;
    d[i] = v; d[i + 1] = v; d[i + 2] = v;
    d[i + 3] = Math.round(Math.abs(n - 0.5) * 32);
  }
  tg.putImageData(img, 0, 0);
  return ctx.createPattern(tile, "repeat");
}

function isSoftwareWebGL(renderer) {
  try {
    const gl = renderer?.getContext?.();
    if (!gl) return false;
    let info = String(gl.getParameter(gl.RENDERER) || "");
    const dbg = gl.getExtension?.("WEBGL_debug_renderer_info");
    if (dbg) info += " " + String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || "");
    return /swiftshader|llvmpipe|software|mesa offscreen/i.test(info);
  } catch {
    return false;
  }
}

function createGlobeTextures(renderer, mobile) {
  const maxTex = renderer?.capabilities?.maxTextureSize || 4096;
  const software = isSoftwareWebGL(renderer);
  const W = !mobile && !software && maxTex >= 4096 ? 4096 : 2048;
  const H = W / 2;
  const S = W / 2048; // scale factor (2.0 on 4K desktop, 1.0 on 2K mobile/software)

  // 1. Albedo Canvas (Physical Earth — clean, zero baked grid/border ghosts so optics toggles stay pure)
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");

  // 2. Bump (R = elevation, G = water specular mask, B = crisp national borders)
  const BW = Math.min(2048, W), BH = BW / 2, BS = BW / 2048;
  const bc = document.createElement("canvas"); bc.width = BW; bc.height = BH;
  const bg = bc.getContext("2d");
  bg.fillStyle = "rgb(0, 255, 0)"; // ocean: elev=0, water=255, border=0
  bg.fillRect(0, 0, BW, BH);

  // --- Deep Bathymetric Ocean ---
  const ocean = g.createLinearGradient(0, 0, 0, H);
  ocean.addColorStop(0.00, "#0b284d");
  ocean.addColorStop(0.18, "#124378");
  ocean.addColorStop(0.36, "#195e9d");
  ocean.addColorStop(0.50, "#1f73b8");
  ocean.addColorStop(0.64, "#175994");
  ocean.addColorStop(0.84, "#103b6b");
  ocean.addColorStop(1.00, "#0a2240");
  g.fillStyle = ocean; g.fillRect(0, 0, W, H);

  // Subtle oceanic bathymetry current bands & mid-ocean ridge glow
  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * H;
    const wave = Math.sin(i * 0.7) * 0.5 + 0.5;
    g.fillStyle = `rgba(128,214,255,${(0.012 + wave * 0.018).toFixed(3)})`;
    g.fillRect(0, y, W, (3 + wave * 12) * S);
  }
  g.save();
  g.strokeStyle = "rgba(74, 172, 232, 0.14)";
  g.lineWidth = 9 * S;
  g.lineCap = "round";
  for (const bnd of TECTONIC_BOUNDARIES) {
    drawSmoothPolyline(g, bnd.pts, W, H);
    g.stroke();
  }
  g.restore();

  const traceCont = (ctx, pts, w, h) => {
    ctx.beginPath();
    pts.forEach(([lon, lat], i) => {
      const x = (lon + 180) / 360 * w;
      const y = (90 - lat) / 180 * h;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.closePath();
  };

  // Pass 1: Coastal shelf bathymetry glow under all landmasses
  for (const cont of REFINED_CONTINENTS) {
    traceCont(g, cont.hdPts, W, H);
    g.save();
    g.lineJoin = "round";
    g.strokeStyle = "rgba(42, 186, 240, 0.22)"; g.lineWidth = 20 * S; g.stroke();
    g.strokeStyle = "rgba(86, 224, 255, 0.34)"; g.lineWidth = 8.5 * S; g.stroke();
    g.restore();
  }

  // Pass 2: Base continent fill + bump lowland elevation (R=68, G=0)
  const grain = createTerrainGrainPattern(g);
  for (const cont of REFINED_CONTINENTS) {
    traceCont(g, cont.hdPts, W, H);
    let minY = H, maxY = 0;
    for (const [, lat] of cont.hdPts) {
      const y = (90 - lat) / 180 * H;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const shade = g.createLinearGradient(0, minY, 0, maxY);
    shade.addColorStop(0, "rgba(255,255,255,0.20)");
    shade.addColorStop(0.5, "rgba(255,255,255,0)");
    shade.addColorStop(1, "rgba(8,24,18,0.22)");
    g.fillStyle = BIOME_COLORS[cont.biome] || BIOME_COLORS.temperate;
    g.fill();
    g.fillStyle = shade;
    g.fill();
    if (grain) {
      g.save(); g.clip(); g.fillStyle = grain; g.fillRect(0, minY, W, maxY - minY); g.restore();
    }
    g.strokeStyle = cont.biome === "polar" ? "rgba(240,250,255,0.9)" : "rgba(204,244,232,0.85)";
    g.lineWidth = 1.5 * S;
    g.stroke();

    traceCont(bg, cont.hdPts, BW, BH);
    bg.fillStyle = cont.biome === "polar" ? "rgb(112, 0, 0)" : "rgb(68, 0, 0)";
    bg.fill();
  }

  // --- Biome & Elevation Relief Patches (low-res bilinear feathering — zero CPU blur stall) ---
  const PW = 512, PH = 256;
  const pc = document.createElement("canvas"); pc.width = PW; pc.height = PH;
  const pg = pc.getContext("2d");
  const pbc = document.createElement("canvas"); pbc.width = PW; pbc.height = PH;
  const pbg = pbc.getContext("2d");
  for (const patch of BIOME_RELIEF_PATCHES) {
    const st = PATCH_STYLE[patch.kind] || PATCH_STYLE.plateau;
    traceCont(pg, patch.pts, PW, PH);
    pg.fillStyle = st.fill;
    pg.fill();
    traceCont(pbg, patch.pts, PW, PH);
    pbg.fillStyle = st.bump;
    pbg.fill();
  }
  g.save(); g.imageSmoothingEnabled = true; g.drawImage(pc, 0, 0, W, H); g.restore();
  bg.save(); bg.imageSmoothingEnabled = true; bg.drawImage(pbc, 0, 0, BW, BH); bg.restore();

  // --- 15 Major Mountain Ranges: Multi-Pass Hypsometric Ridges + Alpine Snow Crests + Bump Heights ---
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const mt of REFINED_MOUNTAINS) {
    const e = mt.elev || 0.7;
    drawSmoothPolyline(g, mt.hdPts, W, H);
    g.strokeStyle = "rgba(86, 62, 42, 0.54)";
    g.lineWidth = (10.5 + e * 11.5) * S;
    g.stroke();

    g.strokeStyle = "rgba(162, 132, 98, 0.68)";
    g.lineWidth = (5.6 + e * 6.2) * S;
    g.stroke();

    g.strokeStyle = e >= 0.75 ? "rgba(250, 250, 246, 0.9)" : "rgba(232, 224, 206, 0.68)";
    g.lineWidth = (1.8 + e * 2.2) * S;
    g.stroke();

    const px = (mt.peakLon + 180) / 360 * W;
    const py = (90 - mt.peakLat) / 180 * H;
    const sz = (3.4 + e * 2.2) * S;
    g.fillStyle = "#fff9e6";
    g.beginPath();
    g.moveTo(px, py - sz);
    g.lineTo(px + sz * 0.85, py + sz * 0.7);
    g.lineTo(px - sz * 0.85, py + sz * 0.7);
    g.closePath();
    g.fill();

    // Multi-pass conical bump ridge (zero CPU blur)
    bg.save();
    bg.lineCap = "round";
    bg.lineJoin = "round";
    drawSmoothPolyline(bg, mt.hdPts, BW, BH);
    const hBase = Math.round(135 + e * 70);
    bg.strokeStyle = `rgba(${hBase}, 0, 0, 0.36)`;
    bg.lineWidth = (18 + e * 13) * BS;
    bg.stroke();
    bg.strokeStyle = `rgba(${hBase}, 0, 0, 0.72)`;
    bg.lineWidth = (11 + e * 8.5) * BS;
    bg.stroke();
    const hPeak = Math.min(255, Math.round(185 + e * 70));
    bg.strokeStyle = `rgb(${hPeak}, 0, 0)`;
    bg.lineWidth = (4 + e * 3.5) * BS;
    bg.stroke();
    bg.restore();
  }
  g.restore();

  // --- 22 Major World Rivers ---
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const rv of REFINED_RIVERS) {
    drawSmoothPolyline(g, rv.hdPts, W, H);
    g.strokeStyle = "rgba(42, 168, 120, 0.32)";
    g.lineWidth = 4.8 * S;
    g.stroke();

    g.strokeStyle = "rgba(66, 206, 255, 0.94)";
    g.lineWidth = 1.9 * S;
    g.stroke();

    g.strokeStyle = "rgba(205, 246, 255, 0.7)";
    g.lineWidth = 0.75 * S;
    g.stroke();

    bg.save();
    bg.lineCap = "round";
    drawSmoothPolyline(bg, rv.hdPts, BW, BH);
    bg.strokeStyle = "rgb(48, 220, 0)";
    bg.lineWidth = 2.1 * BS;
    bg.stroke();
    bg.restore();
  }
  g.restore();

  // --- 18 Major Lakes ---
  g.save();
  for (const lk of WORLD_LAKES) {
    const lx = (lk.lon + 180) / 360 * W;
    const ly = (90 - lk.lat) / 180 * H;
    const rx = Math.max(2.0 * S, (lk.rx / 360) * W);
    const ry = Math.max(1.6 * S, (lk.ry / 180) * H);
    g.fillStyle = "rgba(38, 198, 242, 0.92)";
    g.strokeStyle = "rgba(196, 242, 255, 0.9)";
    g.lineWidth = 0.95 * S;
    g.beginPath(); g.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke();

    bg.fillStyle = "rgb(40, 240, 0)";
    bg.beginPath();
    bg.ellipse((lk.lon + 180) / 360 * BW, (90 - lk.lat) / 180 * BH, Math.max(1.5, (lk.rx / 360) * BW), Math.max(1.2, (lk.ry / 180) * BH), 0, 0, Math.PI * 2);
    bg.fill();
  }
  g.restore();

  // --- 32 National & Regional Borders encoded in Bump Blue Channel (toggled cleanly by uBorderStrength) ---
  bg.save();
  bg.globalCompositeOperation = "lighter";
  bg.strokeStyle = "rgb(0, 0, 235)";
  bg.lineWidth = 1.35 * BS;
  for (const border of REFINED_BORDERS) {
    drawSmoothPolyline(bg, border, BW, BH);
    bg.stroke();
  }
  bg.restore();

  // --- Daytime Metropolitan Urban Dots ---
  g.save();
  const allUrban = [
    ...GLOBE_CITIES.map(x => ({ lat: x.lat, lon: x.lon, big: true })),
    ...WORLD_CITIES.map(x => ({ lat: x.lat, lon: x.lon, big: false }))
  ];
  for (const u of allUrban) {
    const ux = (u.lon + 180) / 360 * W;
    const uy = (90 - u.lat) / 180 * H;
    const r = (u.big ? 2.6 : 1.7) * S;
    const ug = g.createRadialGradient(ux, uy, 0, ux, uy, r * 2.6);
    ug.addColorStop(0, u.big ? "rgba(255, 236, 178, 0.78)" : "rgba(255, 240, 200, 0.56)");
    ug.addColorStop(0.55, "rgba(240, 198, 128, 0.18)");
    ug.addColorStop(1, "rgba(240, 198, 128, 0)");
    g.fillStyle = ug;
    g.beginPath(); g.arc(ux, uy, r * 2.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = u.big ? "#fff4d2" : "rgba(255,244,216,0.88)";
    g.beginPath(); g.arc(ux, uy, r * 0.52, 0, Math.PI * 2); g.fill();
  }
  g.restore();

  const aniso = renderer?.capabilities?.getMaxAnisotropy ? Math.min(16, renderer.capabilities.getMaxAnisotropy()) : 4;
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.anisotropy = aniso;

  const bump = new THREE.CanvasTexture(bc);
  bump.wrapS = THREE.RepeatWrapping;
  bump.anisotropy = aniso;

  // --- 3. High-Res 2048×1024 ISS-Style Night City Lights + Highway Corridors ---
  const NW = 2048, NH = 1024;
  const n = document.createElement("canvas"); n.width = NW; n.height = NH;
  const ng = n.getContext("2d"); ng.fillStyle = "#000"; ng.fillRect(0, 0, NW, NH);

  ng.save();
  ng.lineCap = "round";
  ng.strokeStyle = "rgba(255, 186, 92, 0.42)";
  ng.lineWidth = 2.2;
  for (const corr of METROPOLITAN_CORRIDORS) {
    ng.beginPath();
    corr.forEach(([lat, lon], idx) => {
      const x = (lon + 180) / 360 * NW;
      const y = (90 - lat) / 180 * NH;
      idx ? ng.lineTo(x, y) : ng.moveTo(x, y);
    });
    ng.stroke();
  }
  ng.restore();

  const lightPts = [
    ...CITY_LIGHTS,
    ...WORLD_CITIES.map(wc => [wc.lat, wc.lon, 0.78])
  ];
  for (const [lat, lon, power = 0.85] of lightPts) {
    const x = (lon + 180) / 360 * NW;
    const y = (90 - lat) / 180 * NH;
    const coreR = (7.5 + power * 7.5);
    const coreG = ng.createRadialGradient(x, y, 0, x, y, coreR);
    coreG.addColorStop(0, "rgba(255,248,214,1)");
    coreG.addColorStop(0.32, "rgba(255,200,104,0.74)");
    coreG.addColorStop(1, "rgba(255,140,48,0)");
    ng.fillStyle = coreG; ng.fillRect(x - coreR, y - coreR, coreR * 2, coreR * 2);
    for (let k = 0; k < 10; k++) {
      const ang = (k / 10) * Math.PI * 2 + (lat * 0.13);
      const dist = 2.5 + ((k * 37) % 12) * power;
      const px = x + Math.cos(ang) * dist;
      const py = y + Math.sin(ang) * dist * 0.72;
      const rr = 2.0 + (k % 4) * 1.15;
      const rg = ng.createRadialGradient(px, py, 0, px, py, rr);
      rg.addColorStop(0, "rgba(255,234,168,0.88)");
      rg.addColorStop(0.5, "rgba(255,174,82,0.34)");
      rg.addColorStop(1, "rgba(255,140,48,0)");
      ng.fillStyle = rg; ng.fillRect(px - rr, py - rr, rr * 2, rr * 2);
    }
  }
  const night = new THREE.CanvasTexture(n);
  night.colorSpace = THREE.SRGBColorSpace;
  night.wrapS = THREE.RepeatWrapping;
  night.anisotropy = aniso;

  // --- 4. Clean Swirling Weather Clouds (less hazy, crisp wisps) ---
  const cl = document.createElement("canvas"); cl.width = 2048; cl.height = 1024;
  const cg = cl.getContext("2d");
  for (let i = 0; i < 150; i++) {
    const x = Math.random() * 2048;
    const y = Math.random() * 1024;
    const r = 24 + Math.random() * 92;
    const rg = cg.createRadialGradient(x, y, 0, x, y, r);
    const a = 0.045 + Math.random() * 0.13;
    rg.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`);
    rg.addColorStop(0.52, `rgba(240,248,255,${(a * 0.4).toFixed(3)})`);
    rg.addColorStop(1, "rgba(255,255,255,0)");
    cg.fillStyle = rg;
    cg.save();
    cg.translate(x, y);
    cg.rotate((Math.random() - 0.5) * 0.42);
    cg.beginPath(); cg.ellipse(0, 0, r * 2.1, r * 0.42, 0, 0, Math.PI * 2); cg.fill();
    cg.restore();
  }
  const clouds = new THREE.CanvasTexture(cl);
  clouds.wrapS = THREE.RepeatWrapping;
  clouds.anisotropy = aniso;

  // --- 5. Dynamic Viewport-Centered Local HD Vector Detail Tile (razor-sharp 2× -> 24×) ---
  const D = !mobile && !software ? 1024 : 768;
  const detailCanvas = document.createElement("canvas"); detailCanvas.width = detailCanvas.height = D;
  const detailBumpCanvas = document.createElement("canvas"); detailBumpCanvas.width = detailBumpCanvas.height = D;
  const detailMap = new THREE.CanvasTexture(detailCanvas);
  detailMap.colorSpace = THREE.SRGBColorSpace;
  detailMap.minFilter = THREE.LinearFilter;
  detailMap.magFilter = THREE.LinearFilter;
  detailMap.generateMipmaps = false;
  detailMap.anisotropy = aniso;

  const detailBump = new THREE.CanvasTexture(detailBumpCanvas);
  detailBump.minFilter = THREE.LinearFilter;
  detailBump.magFilter = THREE.LinearFilter;
  detailBump.generateMipmaps = false;
  detailBump.anisotropy = aniso;

  return { map, bump, night, clouds, detailMap, detailBump, detailCanvas, detailBumpCanvas, detailSize: D };
}

// Re-rasterize high-resolution local vector geography around (centerLon, centerLat) when zoomed in.
function renderLocalDetailTile(gs, centerLon, centerLat, zoom) {
  const { detailCanvas, detailBumpCanvas, detailMap, detailBump, detailSize: D } = gs.textures;
  const g = detailCanvas.getContext("2d");
  const bg = detailBumpCanvas.getContext("2d");
  const cosLat = Math.max(0.32, Math.cos(THREE.MathUtils.degToRad(centerLat)));
  const halfLat = THREE.MathUtils.clamp(56 / Math.pow(zoom, 0.92), 2.2, 34);
  const halfLon = THREE.MathUtils.clamp(halfLat / cosLat, 2.4, 52);

  const toXY = (lon, lat) => {
    const relLon = ((((lon - centerLon) + 540) % 360) - 180);
    return [
      (relLon / (halfLon * 2) + 0.5) * D,
      (0.5 - (lat - centerLat) / (halfLat * 2)) * D
    ];
  };
  const inBox = (pts, pad = 6) => {
    for (let i = 0; i < pts.length; i++) {
      const [lon, lat] = pts[i];
      const relLon = ((((lon - centerLon) + 540) % 360) - 180);
      if (Math.abs(relLon) <= halfLon + pad && Math.abs(lat - centerLat) <= halfLat + pad) return true;
    }
    return false;
  };
  const traceLocal = (ctx, pts, closed = false) => {
    ctx.beginPath();
    let started = false, prevLon = 0;
    for (let i = 0; i < pts.length; i++) {
      const [lon, lat] = pts[i];
      if (started && Math.abs(lon - prevLon) > 90) {
        started = false;
      }
      const [x, y] = toXY(lon, lat);
      if (!started) { ctx.moveTo(x, y); started = true; }
      else ctx.lineTo(x, y);
      prevLon = lon;
    }
    if (closed) ctx.closePath();
  };

  // Bathymetric ocean base matched to latitude
  const latNormTop = THREE.MathUtils.clamp((90 - (centerLat + halfLat)) / 180, 0, 1);
  const latNormBot = THREE.MathUtils.clamp((90 - (centerLat - halfLat)) / 180, 0, 1);
  const oceanTone = t => {
    const eq = 1 - Math.abs(t - 0.5) * 2;
    const r = Math.round(12 + eq * 19);
    const gr = Math.round(44 + eq * 71);
    const b = Math.round(82 + eq * 102);
    return `rgb(${r},${gr},${b})`;
  };
  const og = g.createLinearGradient(0, 0, 0, D);
  og.addColorStop(0, oceanTone(latNormTop));
  og.addColorStop(1, oceanTone(latNormBot));
  g.fillStyle = og;
  g.fillRect(0, 0, D, D);

  bg.fillStyle = "rgb(0, 255, 0)";
  bg.fillRect(0, 0, D, D);

  // Coastal shelf + crisp vector continents
  const pxPerDeg = D / (halfLat * 2);
  const shelfW = THREE.MathUtils.clamp(pxPerDeg * 0.55, 4, 24);
  for (const cont of REFINED_CONTINENTS) {
    if (!inBox(cont.hdPts, 32)) continue;
    traceLocal(g, cont.hdPts, true);
    g.save();
    g.lineJoin = "round";
    g.strokeStyle = "rgba(42, 186, 240, 0.24)"; g.lineWidth = shelfW * 1.9; g.stroke();
    g.strokeStyle = "rgba(86, 224, 255, 0.36)"; g.lineWidth = shelfW * 0.85; g.stroke();
    g.restore();

    g.fillStyle = BIOME_COLORS[cont.biome] || BIOME_COLORS.temperate;
    g.fill();
    g.strokeStyle = cont.biome === "polar" ? "rgba(244,252,255,0.92)" : "rgba(208,248,236,0.88)";
    g.lineWidth = THREE.MathUtils.clamp(1.3 + zoom * 0.08, 1.4, 2.8);
    g.stroke();

    traceLocal(bg, cont.hdPts, true);
    bg.fillStyle = cont.biome === "polar" ? "rgb(112, 0, 0)" : "rgb(68, 0, 0)";
    bg.fill();
  }

  // Biome relief patches
  for (const patch of BIOME_RELIEF_PATCHES) {
    if (!inBox(patch.pts, 18)) continue;
    const st = PATCH_STYLE[patch.kind] || PATCH_STYLE.plateau;
    const hdPatch = refineGeoPolyline(patch.pts, true, 1, 0.02);
    traceLocal(g, hdPatch, true);
    g.fillStyle = st.fill;
    g.fill();
    traceLocal(bg, hdPatch, true);
    bg.fillStyle = st.bump;
    bg.fill();
  }

  // Crisp mountain ridges & contour bands
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  bg.save(); bg.lineCap = "round"; bg.lineJoin = "round";
  for (const mt of REFINED_MOUNTAINS) {
    if (!inBox(mt.hdPts, 14)) continue;
    const e = mt.elev || 0.7;
    const wBase = THREE.MathUtils.clamp(pxPerDeg * (0.48 + e * 0.42), 7, 46);
    traceLocal(g, mt.hdPts, false);
    g.strokeStyle = "rgba(86, 62, 42, 0.52)"; g.lineWidth = wBase; g.stroke();
    g.strokeStyle = "rgba(164, 134, 100, 0.68)"; g.lineWidth = wBase * 0.54; g.stroke();
    g.strokeStyle = e >= 0.75 ? "rgba(252, 252, 248, 0.92)" : "rgba(234, 226, 208, 0.72)";
    g.lineWidth = Math.max(1.8, wBase * 0.2); g.stroke();

    // Alpine peak triangle
    const [px, py] = toXY(mt.peakLon, mt.peakLat);
    if (px > -20 && px < D + 20 && py > -20 && py < D + 20) {
      const sz = THREE.MathUtils.clamp(4.5 + zoom * 0.3, 5, 11);
      g.fillStyle = "#fff9e6";
      g.beginPath(); g.moveTo(px, py - sz); g.lineTo(px + sz * 0.85, py + sz * 0.7); g.lineTo(px - sz * 0.85, py + sz * 0.7); g.closePath(); g.fill();
    }

    traceLocal(bg, mt.hdPts, false);
    const hBase = Math.round(138 + e * 68);
    bg.strokeStyle = `rgba(${hBase}, 0, 0, 0.38)`; bg.lineWidth = wBase * 1.15; bg.stroke();
    bg.strokeStyle = `rgba(${hBase}, 0, 0, 0.75)`; bg.lineWidth = wBase * 0.65; bg.stroke();
    const hPeak = Math.min(255, Math.round(188 + e * 67));
    bg.strokeStyle = `rgb(${hPeak}, 0, 0)`; bg.lineWidth = Math.max(2.2, wBase * 0.24); bg.stroke();
  }
  g.restore();
  bg.restore();

  // Razor-sharp vector rivers & lakes
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  bg.save(); bg.lineCap = "round"; bg.lineJoin = "round";
  for (const rv of REFINED_RIVERS) {
    if (!inBox(rv.hdPts, 10)) continue;
    traceLocal(g, rv.hdPts, false);
    g.strokeStyle = "rgba(42, 168, 120, 0.34)"; g.lineWidth = THREE.MathUtils.clamp(pxPerDeg * 0.16, 4.5, 13); g.stroke();
    g.strokeStyle = "rgba(66, 208, 255, 0.96)"; g.lineWidth = THREE.MathUtils.clamp(pxPerDeg * 0.065, 2.0, 5.2); g.stroke();
    g.strokeStyle = "rgba(218, 248, 255, 0.78)"; g.lineWidth = 1.0; g.stroke();

    traceLocal(bg, rv.hdPts, false);
    bg.strokeStyle = "rgb(48, 224, 0)";
    bg.lineWidth = THREE.MathUtils.clamp(pxPerDeg * 0.07, 2.2, 5.5);
    bg.stroke();
  }
  for (const lk of WORLD_LAKES) {
    const relLon = ((((lk.lon - centerLon) + 540) % 360) - 180);
    if (Math.abs(relLon) > halfLon + 4 || Math.abs(lk.lat - centerLat) > halfLat + 4) continue;
    const [lx, ly] = toXY(lk.lon, lk.lat);
    const rx = Math.max(3.2, (lk.rx / (halfLon * 2)) * D);
    const ry = Math.max(2.6, (lk.ry / (halfLat * 2)) * D);
    g.fillStyle = "rgba(38, 198, 242, 0.94)";
    g.strokeStyle = "rgba(206, 246, 255, 0.92)";
    g.lineWidth = 1.25;
    g.beginPath(); g.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke();

    bg.fillStyle = "rgb(40, 244, 0)";
    bg.beginPath(); bg.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); bg.fill();
  }
  g.restore();
  bg.restore();

  // Sharp national borders in blue bump channel (controlled by uBorderStrength)
  bg.save();
  bg.globalCompositeOperation = "lighter";
  bg.strokeStyle = "rgb(0, 0, 245)";
  bg.lineWidth = 1.65;
  for (const border of REFINED_BORDERS) {
    if (!inBox(border, 8)) continue;
    traceLocal(bg, border, false);
    bg.stroke();
  }
  bg.restore();

  // Crisp urban metropolitan cores & arterial ring-road patterns when zoomed into cities
  g.save();
  const allUrban = [
    ...GLOBE_CITIES.map(x => ({ lat: x.lat, lon: x.lon, big: true })),
    ...WORLD_CITIES.map(x => ({ lat: x.lat, lon: x.lon, big: false }))
  ];
  for (const u of allUrban) {
    const relLon = ((((u.lon - centerLon) + 540) % 360) - 180);
    if (Math.abs(relLon) > halfLon + 2 || Math.abs(u.lat - centerLat) > halfLat + 2) continue;
    const [ux, uy] = toXY(u.lon, u.lat);
    const r = THREE.MathUtils.clamp((u.big ? 0.24 : 0.15) * pxPerDeg, u.big ? 4.2 : 2.6, u.big ? 22 : 14);
    const ug = g.createRadialGradient(ux, uy, 0, ux, uy, r * 2.1);
    ug.addColorStop(0, u.big ? "rgba(255, 240, 192, 0.85)" : "rgba(255, 242, 208, 0.68)");
    ug.addColorStop(0.5, "rgba(240, 198, 128, 0.26)");
    ug.addColorStop(1, "rgba(240, 198, 128, 0)");
    g.fillStyle = ug;
    g.beginPath(); g.arc(ux, uy, r * 2.1, 0, Math.PI * 2); g.fill();

    // Subtle concentric urban ring roads & radial spokes at city zoom (>= 4.5x)
    if (zoom >= 4.5 && r >= 6) {
      g.strokeStyle = "rgba(255, 236, 184, 0.44)";
      g.lineWidth = 0.9;
      g.beginPath(); g.arc(ux, uy, r * 0.65, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(ux, uy, r * 1.12, 0, Math.PI * 2); g.stroke();
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2 + (u.lat * 0.17);
        g.beginPath();
        g.moveTo(ux + Math.cos(ang) * r * 0.3, uy + Math.sin(ang) * r * 0.3);
        g.lineTo(ux + Math.cos(ang) * r * 1.35, uy + Math.sin(ang) * r * 1.35);
        g.stroke();
      }
    }
    g.fillStyle = u.big ? "#fff7de" : "rgba(255,246,220,0.92)";
    g.beginPath(); g.arc(ux, uy, Math.max(1.8, r * 0.26), 0, Math.PI * 2); g.fill();
  }
  g.restore();

  detailMap.needsUpdate = true;
  detailBump.needsUpdate = true;

  gs.earthMat.uniforms.uDetailBounds.value.set(centerLon, centerLat, halfLon, halfLat);
  gs.detailState.centerLon = centerLon;
  gs.detailState.centerLat = centerLat;
  gs.detailState.halfLon = halfLon;
  gs.detailState.halfLat = halfLat;
  gs.detailState.zoom = zoom;
  gs.detailState.ready = true;
  gs.detailState.renders += 1;
}

export function refreshGlobeDetailTile(gs, force = false) {
  if (!gs?.textures?.detailCanvas) return false;
  const z = gs.zoom || 1;
  if (z < 1.85) {
    gs.earthMat.uniforms.uDetailAlpha.value = 0.0;
    return false;
  }
  const centerLon = (((-THREE.MathUtils.radToDeg(gs.rotY) - 90) % 360) + 540) % 360 - 180;
  const centerLat = THREE.MathUtils.clamp(THREE.MathUtils.radToDeg(gs.rotX), -82, 82);
  const now = performance.now();
  const st = gs.detailState;
  const dLon = Math.abs((((centerLon - st.centerLon) + 540) % 360) - 180);
  const dLat = Math.abs(centerLat - st.centerLat);
  const movedEnough = !st.ready
    || dLon > st.halfLon * 0.22
    || dLat > st.halfLat * 0.22
    || Math.abs(z - st.zoom) / Math.max(1, st.zoom) > 0.24;

  if (force || (movedEnough && now - st.lastMs >= 180)) {
    st.lastMs = now;
    renderLocalDetailTile(gs, centerLon, centerLat, z);
  }
  const targetAlpha = st.ready ? THREE.MathUtils.clamp((z - 1.8) / 1.1, 0, 1) : 0;
  gs.earthMat.uniforms.uDetailAlpha.value = targetAlpha;
  return st.ready;
}

function createEarthShader(textures) {
  const sunDir = computeSubsolarDir(new Date(), 0);
  return new THREE.ShaderMaterial({
    uniforms: {
      uDayMap: { value: textures.map },
      uBumpMap: { value: textures.bump },
      uNightMap: { value: textures.night },
      uDetailMap: { value: textures.detailMap },
      uDetailBump: { value: textures.detailBump },
      uDetailBounds: { value: new THREE.Vector4(112.0, 20.0, 25.0, 20.0) },
      uDetailAlpha: { value: 0.0 },
      uDetailTexel: { value: 1.0 / (textures.detailSize || 768) },
      uSunDir: { value: sunDir },
      uMode: { value: 0.0 }, // 0 = daynight, 1 = orbits, 2 = wind, 3 = hdtopo
      uLightingMode: { value: 0.0 }, // 0 = live day/night, 1 = pure daylight, 2 = pure night
      uCityLights: { value: 1.0 },
      uAtmoStrength: { value: 1.0 },
      uBorderStrength: { value: 1.0 },
      uZoom: { value: 1.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vObjNormal;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vObjNormal = normalize(normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform sampler2D uDayMap;
      uniform sampler2D uBumpMap;
      uniform sampler2D uNightMap;
      uniform sampler2D uDetailMap;
      uniform sampler2D uDetailBump;
      uniform vec4 uDetailBounds;
      uniform float uDetailAlpha;
      uniform float uDetailTexel;
      uniform vec3 uSunDir;
      uniform float uMode;
      uniform float uLightingMode;
      uniform float uCityLights;
      uniform float uAtmoStrength;
      uniform float uBorderStrength;
      uniform float uZoom;
      varying vec2 vUv;
      varying vec3 vObjNormal;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;

      // Infinite-resolution GPU procedural spherical micro-detail so 8x-24x city zooms stay crisp
      float hash3(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }
      float vnoise(vec3 x) {
        vec3 i = floor(x);
        vec3 f = fract(x);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mix(hash3(i + vec3(0,0,0)), hash3(i + vec3(1,0,0)), f.x),
              mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x),
              mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y),
          f.z
        );
      }
      float fbm3(vec3 p) {
        float v = 0.0;
        v += 0.54 * vnoise(p); p *= 2.07;
        v += 0.30 * vnoise(p); p *= 2.03;
        v += 0.16 * vnoise(p);
        return v;
      }
      float ridgedFbm(vec3 p) {
        float v = 0.0;
        v += 0.56 * (1.0 - abs(vnoise(p) * 2.0 - 1.0)); p *= 2.12;
        v += 0.29 * (1.0 - abs(vnoise(p) * 2.0 - 1.0)); p *= 2.08;
        v += 0.15 * (1.0 - abs(vnoise(p) * 2.0 - 1.0));
        return v;
      }

      // Analytical zoom-adaptive hairline graticule (never blurs at 24x, toggles cleanly with uBorderStrength)
      float graticuleMask(float lon, float lat, float zoom) {
        float stepDeg = zoom > 10.0 ? 2.0 : (zoom > 4.2 ? 5.0 : (zoom > 2.0 ? 10.0 : 15.0));
        float lineW = clamp(0.11 / pow(max(1.0, zoom), 0.85), 0.006, 0.12);
        float lonDist = abs(fract((lon + 180.0) / stepDeg + 0.5) - 0.5) * stepDeg;
        float latDist = abs(fract((lat + 90.0) / stepDeg + 0.5) - 0.5) * stepDeg;
        float gx = 1.0 - smoothstep(lineW * 0.45, lineW * 1.45, lonDist);
        float gy = 1.0 - smoothstep(lineW * 0.45, lineW * 1.45, latDist);
        float eq = 1.0 - smoothstep(lineW * 0.7, lineW * 2.2, abs(lat));
        return clamp(max(max(gx, gy) * 0.55, eq * 0.9), 0.0, 1.0);
      }

      void main() {
        vec3 dayCol = texture2D(uDayMap, vUv).rgb;
        vec3 bumpSample = texture2D(uBumpMap, vUv).rgb;
        vec3 nightCol = texture2D(uNightMap, vUv).rgb;

        float lon = vUv.x * 360.0 - 180.0;
        float lat = vUv.y * 180.0 - 90.0;

        // Seamless Dynamic Local HD Vector Tile blend for razor-sharp close-ups (2x -> 24x)
        float detailMask = 0.0;
        vec2 localUv = vec2(0.5);
        if (uDetailAlpha > 0.01) {
          float dLon = mod(lon - uDetailBounds.x + 540.0, 360.0) - 180.0;
          float dLat = lat - uDetailBounds.y;
          localUv = vec2(
            dLon / (uDetailBounds.z * 2.0) + 0.5,
            dLat / (uDetailBounds.w * 2.0) + 0.5
          );
          float edge = min(min(localUv.x, 1.0 - localUv.x), min(localUv.y, 1.0 - localUv.y));
          detailMask = smoothstep(0.0, 0.14, edge) * uDetailAlpha;
          if (detailMask > 0.005) {
            vec3 dCol = texture2D(uDetailMap, localUv).rgb;
            vec3 dBump = texture2D(uDetailBump, localUv).rgb;
            dayCol = mix(dayCol, dCol, detailMask);
            bumpSample = mix(bumpSample, dBump, detailMask);
          }
        }

        float hC = bumpSample.r;
        float waterMask = bumpSample.g;
        float borderMask = bumpSample.b;

        // Analytical UV finite-difference relief normal perturbation + GPU micro-relief on close-up
        vec2 texel = vec2(1.0 / 2048.0, 1.0 / 1024.0);
        float hR = texture2D(uBumpMap, vUv + vec2(texel.x, 0.0)).r;
        float hU = texture2D(uBumpMap, vUv + vec2(0.0, texel.y)).r;
        if (detailMask > 0.005) {
          float dhR = texture2D(uDetailBump, clamp(localUv + vec2(uDetailTexel, 0.0), 0.0, 1.0)).r;
          float dhU = texture2D(uDetailBump, clamp(localUv + vec2(0.0, uDetailTexel), 0.0, 1.0)).r;
          hR = mix(hR, dhR, detailMask);
          hU = mix(hU, dhU, detailMask);
        }

        float zoomDetail = clamp((uZoom - 1.65) / 5.0, 0.0, 1.0);
        vec3 N = normalize(vObjNormal);
        float micro = 0.0;
        float microFine = 0.0;
        float ridge = 0.0;
        if (zoomDetail > 0.001) {
          micro = (fbm3(N * 68.0) - 0.5) * zoomDetail * (1.0 - waterMask * 0.72);
          ridge = (ridgedFbm(N * 145.0) - 0.55) * zoomDetail * smoothstep(0.22, 0.72, hC);
          microFine = (vnoise(N * 240.0) - 0.5) * zoomDetail * (0.35 + hC * 0.85);
        }
        float reliefGain = (uMode > 2.5 ? 6.8 : 4.2) * (1.0 + clamp((uZoom - 1.0) * 0.14, 0.0, 1.4));
        vec3 upRef = abs(N.y) < 0.98 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 T = normalize(cross(upRef, N));
        vec3 B = cross(N, T);
        vec3 reliefN = normalize(
          N - T * ((hR - hC) * reliefGain + microFine * 0.28 + ridge * 0.22)
            - B * ((hU - hC) * reliefGain - micro * 0.30 + ridge * 0.18)
        );

        // Crisp terrain/water micro-grain & subtle contrast boost at high zoom
        dayCol *= (1.0 + micro * 0.15 + ridge * 0.16 + microFine * 0.07);
        dayCol = mix(dayCol, clamp((dayCol - 0.45) * 1.12 + 0.45, 0.0, 1.0), zoomDetail * 0.45);

        vec3 sun = normalize(uSunDir);
        float ndlSmooth = dot(N, sun);
        float ndlRelief = dot(reliefN, sun);

        // Lighting mode override: 0 = live day/night, 1 = pure crisp daylight, 2 = pure night lights
        float dayMix = smoothstep(-0.18, 0.20, ndlSmooth);
        float twilight = exp(-pow(ndlSmooth * 4.8, 2.0));
        if (uLightingMode > 0.5 && uLightingMode < 1.5) {
          dayMix = 1.0;
          twilight = 0.0;
          ndlRelief = dot(reliefN, normalize(vec3(0.42, 0.52, 0.74)));
        } else if (uLightingMode > 1.5) {
          dayMix = 0.0;
          twilight = 0.0;
        }

        float fresnel = pow(1.0 - max(0.0, dot(normalize(vViewNormal), normalize(vViewDir))), 2.55);

        // Specular glint over oceans, lakes & major rivers
        float spec = pow(max(0.0, ndlRelief), 16.0) * waterMask * 0.38;

        // Crisp physical day hemisphere with directional mountain shading
        float hillshade = mix(0.64 + 0.70 * max(0.0, ndlRelief), 0.78 + 0.52 * max(0.0, ndlRelief), waterMask);
        vec3 dayBase = dayCol * hillshade + vec3(0.56, 0.86, 1.0) * spec;

        // Night hemisphere: deep cobalt indigo + toggleable ISS golden metropolitan lights
        float cityGrid = mix(1.0, 1.42, zoomDetail);
        if (zoomDetail > 0.001 && uCityLights > 0.01 && (nightCol.r + nightCol.g) > 0.02) {
          cityGrid *= (0.76 + 0.48 * vnoise(N * 280.0));
        }
        vec3 nightBase = dayCol * 0.34 + vec3(0.022, 0.068, 0.16)
          + nightCol * vec3(1.26, 0.98, 0.66) * (1.92 * cityGrid * uCityLights);

        vec3 color = mix(nightBase, dayBase, dayMix);

        // Golden-crimson Rayleigh/Mie sunset band along live terminator (suppressed when atmosphere off)
        color += vec3(1.0, 0.56, 0.24) * twilight * 0.34 * (1.0 - step(0.5, uMode)) * (0.35 + 0.65 * uAtmoStrength);

        if (uMode > 2.5) {
          // Mode 3: HD Physical Topography ("山川地貌")
          vec3 topoSun = normalize(vec3(0.45, 0.55, 0.70));
          float topoNdl = dot(reliefN, topoSun);
          float topoShade = 0.70 + 0.56 * max(0.0, topoNdl);
          vec3 topoCol = dayCol * topoShade + vec3(0.46, 0.84, 1.0) * waterMask * 0.14;
          color = topoCol;
        } else if (uMode > 0.5) {
          // Mode 1 (orbits) / Mode 2 (wind): sleek analytical telemetry globe
          vec3 darkGeo = dayCol * 0.42 + nightCol * (1.65 * uCityLights) + vec3(0.04, 0.14, 0.28);
          color = mix(color, darkGeo, uMode > 1.5 ? 0.72 : 0.42);
        }

        // Toggleable crisp national borders + razor-sharp analytical graticule
        if (uBorderStrength > 0.01) {
          float bGain = (uMode > 2.5 ? 0.34 : 0.22) + clamp((uZoom - 1.0) * 0.06, 0.0, 0.38);
          color += vec3(1.0, 0.93, 0.72) * borderMask * bGain * uBorderStrength;
          float gLine = graticuleMask(lon, lat, uZoom);
          color += vec3(0.76, 0.92, 1.0) * gLine * (0.14 * uBorderStrength);
        }

        // Toggleable atmospheric rim scatter (cleanly fades at deep zoom to preserve crystal clarity)
        float rimFade = mix(0.58, 0.22, clamp((uZoom - 1.8) / 8.0, 0.0, 1.0)) * uAtmoStrength;
        color += vec3(0.46, 0.84, 1.0) * fresnel * rimFade;
        gl_FragColor = vec4(color, 1.0);
      }
    `
  });
}

function buildWindStreams(spin, R, mobile) {
  const count = mobile ? 260 : 520;
  const pos = new Float32Array(count * 3);
  const segPos = new Float32Array(count * 6);
  const segCol = new Float32Array(count * 6);
  const meta = [];
  for (let i = 0; i < count; i++) {
    const lat = (Math.random() * 144 - 72);
    const lon = Math.random() * 360 - 180;
    const alt = R * (1.028 + Math.random() * 0.036);
    const speed = Math.abs(lat) < 28 ? -(15 + Math.random() * 12) : (17 + Math.random() * 17);
    const v = globeVec(lat, lon, alt);
    const tail = globeVec(lat, lon - Math.sign(speed) * 7.0, alt);
    pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
    const s = i * 6;
    segPos[s] = tail.x; segPos[s + 1] = tail.y; segPos[s + 2] = tail.z;
    segPos[s + 3] = v.x; segPos[s + 4] = v.y; segPos[s + 5] = v.z;
    const trade = Math.abs(lat) < 28;
    segCol[s] = 0.04; segCol[s + 1] = 0.12; segCol[s + 2] = 0.22;
    segCol[s + 3] = trade ? 0.36 : 0.68; segCol[s + 4] = trade ? 0.94 : 0.90; segCol[s + 5] = 1.0;
    meta.push({ lat, lon, alt, speed });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xa6f6ff,
    size: mobile ? 0.12 : 0.14,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const pts = new THREE.Points(geo, mat);
  spin.add(pts);

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute("position", new THREE.BufferAttribute(segPos, 3));
  lineGeo.setAttribute("color", new THREE.BufferAttribute(segCol, 3));
  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false
  });
  const lines = new THREE.LineSegments(lineGeo, lineMat);
  spin.add(lines);

  const belts = new THREE.Group();
  belts.visible = false;
  [
    [0, 0xfb923c, 0.42],
    [30, 0x38bdf8, 0.34],
    [-30, 0x38bdf8, 0.34],
    [60, 0xa78bfa, 0.30],
    [-60, 0xa78bfa, 0.30]
  ].forEach(([lat, col, op]) => {
    const phi = (90 - lat) * Math.PI / 180;
    const rr = R * 1.022 * Math.sin(phi);
    const yy = R * 1.022 * Math.cos(phi);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(rr, 0.012, 6, 128),
      new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = yy;
    belts.add(ring);
  });
  spin.add(belts);

  return { pts, mat, geo, lines, lineMat, lineGeo, segPos, belts, meta };
}

function buildCityBeacons(spin, R, mobile, workPickables, glowSprite) {
  const markers = [], arcs = [];
  const HQ = GLOBE_CITIES[GLOBE_CITIES.length - 1];
  const hqVec = globeVec(HQ.lat, HQ.lon, R * 1.006);
  for (const m of GLOBE_CITIES) {
    const work = WORKS.find(w => w.id === m.workId);
    if (!work) continue;
    const pos = globeVec(m.lat, m.lon, R * 1.008);
    const holder = new THREE.Group();
    holder.position.copy(pos);
    holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize());
    spin.add(holder);

    const glow = glowSprite(work.accent, mobile ? 0.68 : 0.88, 0.52);
    holder.add(glow);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.024, mobile ? 0.14 : 0.19, 6),
      new THREE.MeshBasicMaterial({ color: work.accent, transparent: true, opacity: 0.92, toneMapped: false })
    );
    stem.rotation.x = Math.PI / 2;
    stem.position.z = mobile ? 0.07 : 0.095;
    holder.add(stem);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(mobile ? 0.052 : 0.068, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xfffaf0, toneMapped: false })
    );
    core.position.z = mobile ? 0.14 : 0.19;
    holder.add(core);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(mobile ? 0.14 : 0.18, 0.014, 8, 40),
      new THREE.MeshBasicMaterial({ color: work.accent, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    );
    ring.position.z = 0.03;
    holder.add(ring);

    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(mobile ? 0.42 : 0.52, 10, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.userData.workId = work.id;
    hit.userData.city = m;
    holder.add(hit);
    workPickables.push(hit);

    markers.push({ work, m, holder, glow, ring, core, hit, hover: 0, phase: Math.random() * 6.28 });

    if (m.workId !== HQ.workId) {
      const end = pos.clone();
      const mid = hqVec.clone().add(end).multiplyScalar(0.5).normalize()
        .multiplyScalar(R * (1.20 + 0.18 * hqVec.distanceTo(end) / (2 * R)));
      const curve = new THREE.QuadraticBezierCurve3(hqVec.clone(), mid, end);
      const lineMat = new THREE.LineBasicMaterial({ color: work.accent, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(56)), lineMat);
      spin.add(line);
      const pulse = glowSprite(work.accent, mobile ? 0.24 : 0.32, 0.92);
      spin.add(pulse);
      arcs.push({ curve, line, pulse, lineMat, speed: 0.22 + Math.random() * 0.12, offset: Math.random() });
    }
  }
  return { markers, arcs };
}

function buildSurfaceProbe(spin, glowSprite) {
  const holder = new THREE.Group();
  holder.visible = false;
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 8, 48), ringMat);
  holder.add(ring);
  const pulseMat = new THREE.MeshBasicMaterial({ color: 0x7be8ff, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const pulseRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.01, 8, 48), pulseMat);
  holder.add(pulseRing);
  const pin = glowSprite(0xffdf9e, 0.48, 0.95);
  pin.position.z = 0.04;
  holder.add(pin);
  spin.add(holder);
  return { holder, ring, ringMat, pulseRing, pulseMat, active: false, lat: 0, lon: 0, age: 0 };
}

function syncOpticsUniforms(gs) {
  if (!gs?.earthMat?.uniforms) return;
  const u = gs.earthMat.uniforms;
  u.uLightingMode.value = gs.opts.lighting === "daylight" ? 1.0 : gs.opts.lighting === "night" ? 2.0 : 0.0;
  u.uCityLights.value = gs.opts.lights ? 1.0 : 0.0;
  u.uAtmoStrength.value = gs.opts.atmosphere ? 1.0 : 0.0;
  u.uBorderStrength.value = gs.opts.borders ? 1.0 : 0.0;
  if (gs.atmo) gs.atmo.visible = !!gs.opts.atmosphere;
  if (gs.halo) gs.halo.visible = !!gs.opts.atmosphere;
  if (gs.neb1) gs.neb1.visible = !!gs.opts.atmosphere;
  if (gs.neb2) gs.neb2.visible = !!gs.opts.atmosphere;
  for (const a of gs.arcs) {
    if (a.line) a.line.visible = !!gs.opts.orbits;
    if (a.pulse) a.pulse.visible = !!gs.opts.orbits;
  }
  for (const mk of gs.markers) {
    mk.holder.visible = !!gs.opts.labels;
  }
  document.body.dataset.globeLighting = gs.opts.lighting;
  document.body.dataset.globeLights = String(!!gs.opts.lights);
  document.body.dataset.globeClouds = String(!!gs.opts.clouds);
  document.body.dataset.globeAtmo = String(!!gs.opts.atmosphere);
  document.body.dataset.globeOrbits = String(!!gs.opts.orbits);
  document.body.dataset.globeLabels = String(!!gs.opts.labels);
  document.body.dataset.globeBorders = String(!!gs.opts.borders);
}

export function setGlobeOption(gs, key, value) {
  if (!gs?.opts || !(key in gs.opts)) return null;
  if (key === "lighting") {
    gs.opts.lighting = ["daynight", "daylight", "night"].includes(value) ? value : "daynight";
    if (gs.layer === "hdtopo" && gs.opts.lighting !== "daylight") {
      gs.layer = "daynight";
      gs.earthMat.uniforms.uMode.value = 0.0;
      document.body.dataset.globeLayer = "daynight";
    }
  } else {
    gs.opts[key] = !!value;
  }
  syncOpticsUniforms(gs);
  return gs.opts[key];
}

export function applyGlobeOpticsPreset(gs, presetId) {
  if (!gs?.opts) return null;
  if (presetId === "clean-hd") {
    Object.assign(gs.opts, {
      lighting: "daylight",
      lights: false,
      clouds: false,
      atmosphere: false,
      orbits: false,
      labels: true,
      borders: true
    });
    gs.layer = "daynight";
    gs.earthMat.uniforms.uMode.value = 0.0;
    document.body.dataset.globeLayer = "daynight";
  } else if (presetId === "night-glow") {
    Object.assign(gs.opts, {
      lighting: "night",
      lights: true,
      clouds: false,
      atmosphere: true,
      orbits: true,
      labels: true,
      borders: false
    });
    gs.layer = "daynight";
    gs.earthMat.uniforms.uMode.value = 0.0;
    document.body.dataset.globeLayer = "daynight";
  } else {
    Object.assign(gs.opts, DEFAULT_GLOBE_OPTS);
    gs.layer = "daynight";
    gs.earthMat.uniforms.uMode.value = 0.0;
    document.body.dataset.globeLayer = "daynight";
  }
  syncOpticsUniforms(gs);
  return { ...gs.opts };
}

export function getGlobeOptions(gs) {
  return gs?.opts ? { ...gs.opts } : { ...DEFAULT_GLOBE_OPTS };
}

export function addGlobeWorld({ root, renderer, theme, workPickables, glowSprite, centered = false, radius = null }) {
  const mobile = innerWidth < 700;
  const R = radius ?? (mobile ? 2.72 : 3.55);
  const baseCenter = centered
    ? new THREE.Vector3(0, 0.04, -0.35)
    : new THREE.Vector3(mobile ? 0 : 2.35, mobile ? 0.12 : 0.38, -0.35);
  const center = baseCenter.clone();

  const group = new THREE.Group();
  group.position.copy(center);
  root.add(group);

  const tilt = new THREE.Group();
  tilt.rotation.z = mobile ? -0.05 : -0.09;
  group.add(tilt);

  const spin = new THREE.Group();
  tilt.add(spin);

  const software = isSoftwareWebGL(renderer);
  const textures = createGlobeTextures(renderer, mobile);
  const earthMat = createEarthShader(textures);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R, mobile || software ? 72 : 128, mobile || software ? 54 : 84), earthMat);
  earth.userData.isEarthSurface = true;
  spin.add(earth);

  const cloudMat = new THREE.MeshStandardMaterial({
    map: textures.clouds, transparent: true, opacity: 0.32, depthWrite: false, roughness: 0.95, metalness: 0, emissive: 0x26486e, emissiveIntensity: 0.25
  });
  const cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(R * 1.013, 72, 54), cloudMat);
  spin.add(cloudMesh);

  // Outer Fresnel Rayleigh atmosphere shell (cleaner, non-muddy default)
  const atmoMat = new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uColor: { value: new THREE.Color(0x68c4ff) }, uPower: { value: 2.65 }, uIntensity: { value: 1.18 } },
    vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; uniform vec3 uColor; uniform float uPower; uniform float uIntensity; void main(){ float rim=pow(1.0-abs(dot(normalize(vN),normalize(vV))),uPower); gl_FragColor=vec4(uColor*rim*uIntensity,rim*0.88); }"
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.115, 64, 48), atmoMat);
  group.add(atmo);

  const halo = glowSprite(0x52b4ff, mobile ? 7.2 : 10.2, 0.24);
  halo.position.copy(center);
  root.add(halo);
  const neb1 = glowSprite(0x3a7be0, mobile ? 11 : 18, 0.10);
  neb1.position.set(center.x - 4.0, center.y + 2.8, -12);
  root.add(neb1);
  const neb2 = glowSprite(0xe07e52, mobile ? 8 : 14, 0.07);
  neb2.position.set(center.x + 4.4, center.y - 2.4, -13);
  root.add(neb2);

  // Tilted luminous orbital rings + satellites
  const ringGroup = new THREE.Group();
  group.add(ringGroup);
  const ringMats = [];
  [[1.22, 0.42, theme.leaf], [1.38, 0.28, theme.leaf2], [1.54, 0.16, 0xffffff]].forEach(([mul, op, col], i) => {
    const rMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * mul, 0.015, 8, 180), rMat);
    ring.rotation.x = Math.PI / 2.25 + i * 0.22;
    ring.rotation.y = i * 0.36;
    ringGroup.add(ring);
    ringMats.push({ mat: rMat, base: op });
  });

  const satellites = [0, 1, 2].map(i => {
    const pivot = new THREE.Group();
    pivot.rotation.x = Math.PI / 2.25 + i * 0.22;
    pivot.rotation.y = i * 1.15;
    const dot = glowSprite(i % 2 ? theme.leaf2 : theme.leaf, mobile ? 0.32 : 0.44, 0.95);
    dot.position.set(R * (1.22 + i * 0.16), 0, 0);
    pivot.add(dot);
    ringGroup.add(pivot);
    return { pivot, speed: (i % 2 ? -0.28 : 0.38) * (1 + i * 0.1) };
  });

  const { markers, arcs } = buildCityBeacons(spin, R, mobile, workPickables, glowSprite);
  const wind = buildWindStreams(spin, R, mobile);
  const probe = buildSurfaceProbe(spin, glowSprite);

  // Subtle personal narrative beacon (active build / latest commit pulse)
  const narrativeHolder = new THREE.Group();
  narrativeHolder.visible = false;
  const nRingMat = new THREE.MeshBasicMaterial({
    color: 0xe68462, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
  });
  const nRing = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.095, 32), nRingMat);
  const nWaveMat = new THREE.MeshBasicMaterial({
    color: 0xffb38a, transparent: true, opacity: 0.72, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false
  });
  const nWave = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.135, 32), nWaveMat);
  const nCore = glowSprite(0xe68462, 0.42, 0.92);
  narrativeHolder.add(nRing, nWave, nCore);
  spin.add(narrativeHolder);
  const narrativePulse = {
    holder: narrativeHolder, ring: nRing, wave: nWave, waveMat: nWaveMat,
    active: false, lat: 30.27, lon: 120.15, age: 0, label: ""
  };

  // Orient East Asia (China) squarely facing the camera on load
  const initRotY = THREE.MathUtils.degToRad(-112 - 90);
  const state = {
    group, tilt, spin, earth, cloudMesh, cloudMat, earthMat, atmo, atmoMat, halo, neb1, neb2,
    ringGroup, ringMats, satellites, markers, arcs, wind, probe, narrativePulse, textures, R, center, baseCenter,
    fullscreenBlend: 0,
    layer: "daynight",
    opts: { ...DEFAULT_GLOBE_OPTS },
    detailState: { ready: false, centerLon: 112, centerLat: 20, halfLon: 25, halfLat: 20, zoom: 1, lastMs: 0, renders: 0 },
    zoom: 1.0, tZoom: 1.0,
    camTilt: 0.0, tCamTilt: 0.0,
    rotY: initRotY, rotX: 0.36,
    tRotY: initRotY, tRotX: 0.36,
    vRotY: 0, vRotX: 0,
    flying: false,
    autoSpin: true,
    solarTimelapse: false,
    solarOffsetHours: 0,
    tour: { active: false, index: 0, phase: "dwell", timer: 0 }
  };
  spin.rotation.y = state.rotY;
  tilt.rotation.x = state.rotX;
  syncOpticsUniforms(state);
  document.body.dataset.globeMarkers = String(markers.length);
  document.body.dataset.globeZoom = "1.00";
  document.body.dataset.globeLayer = "daynight";
  return state;
}

export function setGlobeLayer(gs, layer) {
  if (!gs) return;
  const next = ["daynight", "hdtopo", "orbits", "wind"].includes(layer) ? layer : "daynight";
  gs.layer = next;
  gs.earthMat.uniforms.uMode.value = next === "hdtopo" ? 3.0 : next === "wind" ? 2.0 : next === "orbits" ? 1.0 : 0.0;
  if (next === "orbits" && !gs.opts.orbits) gs.opts.orbits = true;
  gs.ringMats.forEach(r => { r.mat.opacity = next === "orbits" ? Math.min(0.95, r.base * 1.9) : next === "hdtopo" ? r.base * 0.42 : r.base; });
  gs.arcs.forEach(a => { a.lineMat.opacity = next === "orbits" ? 0.9 : next === "hdtopo" ? 0.32 : 0.5; });
  if (gs.wind?.belts) gs.wind.belts.visible = next === "wind";
  syncOpticsUniforms(gs);
  document.body.dataset.globeLayer = next;
}

export function setGlobeZoom(gs, nextZoom) {
  if (!gs) return 1;
  gs.tZoom = THREE.MathUtils.clamp(Number(nextZoom) || 1, GLOBE_MIN_ZOOM, GLOBE_MAX_ZOOM);
  return gs.tZoom;
}

export function setGlobeProbe(gs, lat, lon) {
  if (!gs?.probe) return;
  const pos = globeVec(lat, lon, gs.R * 1.008);
  gs.probe.holder.position.copy(pos);
  gs.probe.holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize());
  gs.probe.holder.visible = true;
  gs.probe.active = true;
  gs.probe.lat = lat;
  gs.probe.lon = lon;
  gs.probe.age = 0;
}

export function clearGlobeProbe(gs) {
  if (!gs?.probe) return;
  gs.probe.active = false;
  gs.probe.holder.visible = false;
}

export function flyGlobeToLatLon(gs, lat, lon, targetZoom = null, targetTilt = null) {
  if (!gs) return false;
  const targetY = THREE.MathUtils.degToRad(-lon - 90);
  let dy = targetY - gs.rotY;
  while (dy > Math.PI) dy -= Math.PI * 2;
  while (dy < -Math.PI) dy += Math.PI * 2;
  gs.tRotY = gs.rotY + dy;
  gs.tRotX = THREE.MathUtils.clamp(THREE.MathUtils.degToRad(lat), -1.55, 1.55);
  if (targetZoom !== null) gs.tZoom = THREE.MathUtils.clamp(targetZoom, GLOBE_MIN_ZOOM, GLOBE_MAX_ZOOM);
  if (targetTilt !== null) gs.tCamTilt = THREE.MathUtils.clamp(targetTilt, 0, 0.95);
  gs.vRotY = 0; gs.vRotX = 0;
  gs.flying = true;
  return true;
}

export function flyGlobeToWork(gs, workId, targetZoom = null) {
  if (!gs) return false;
  const mk = gs.markers.find(m => m.work.id === workId);
  if (!mk) return false;
  return flyGlobeToLatLon(gs, mk.m.lat, mk.m.lon, targetZoom);
}

export function startGlobeTour(gs, onStopCity = null) {
  if (!gs) return false;
  gs.tour.active = true;
  gs.tour.index = 0;
  gs.tour.timer = 0;
  gs.tour.onStopCity = onStopCity;
  const first = GLOBE_CITIES[0];
  flyGlobeToLatLon(gs, first.lat, first.lon, 4.6, 0.28);
  onStopCity?.(first);
  return true;
}

export function stopGlobeTour(gs) {
  if (!gs?.tour) return;
  gs.tour.active = false;
  gs.tour.timer = 0;
}

export function setGlobeSolarTimelapse(gs, enabled) {
  if (!gs) return false;
  gs.solarTimelapse = !!enabled;
  if (!gs.solarTimelapse) {
    gs.solarOffsetHours = 0;
    if (gs.earthMat?.uniforms?.uSunDir) {
      gs.earthMat.uniforms.uSunDir.value.copy(computeSubsolarDir(new Date(), 0));
    }
  }
  return gs.solarTimelapse;
}

export function updateGlobeWorld(gs, dt, time, hoveredWork, dragging, fullscreen = false) {
  if (!gs) return;

  // Smoothly center the Earth in fullscreen immersive mode
  const targetFs = fullscreen ? 1 : 0;
  gs.fullscreenBlend += (targetFs - gs.fullscreenBlend) * Math.min(1, dt * 8);
  const f = gs.fullscreenBlend;
  gs.center.set(
    THREE.MathUtils.lerp(gs.baseCenter.x, 0, f),
    THREE.MathUtils.lerp(gs.baseCenter.y, 0.08, f),
    gs.baseCenter.z
  );
  gs.group.position.copy(gs.center);
  if (gs.halo) gs.halo.position.copy(gs.center);

  // Cinematic 7-city Fly Tour choreographer
  if (gs.tour.active) {
    if (dragging) {
      stopGlobeTour(gs);
    } else {
      gs.tour.timer += dt;
      if (gs.tour.timer > 4.2) {
        gs.tour.timer = 0;
        gs.tour.index = (gs.tour.index + 1) % GLOBE_CITIES.length;
        const c = GLOBE_CITIES[gs.tour.index];
        flyGlobeToLatLon(gs, c.lat, c.lon, 4.8, 0.3);
        gs.tour.onStopCity?.(c);
      }
    }
  }

  // Smooth zoom & free horizon tilt interpolation
  gs.zoom += (gs.tZoom - gs.zoom) * Math.min(1, dt * 8.5);
  gs.camTilt += (gs.tCamTilt - gs.camTilt) * Math.min(1, dt * 7.5);
  gs.earthMat.uniforms.uZoom.value = gs.zoom;

  // Real-time sun or 24-hour smooth solar timelapse
  if (gs.solarTimelapse) {
    gs.solarOffsetHours = (gs.solarOffsetHours + dt * 2.4) % 24;
    gs.earthMat.uniforms.uSunDir.value.copy(computeSubsolarDir(new Date(), gs.solarOffsetHours));
  } else {
    gs.solarSyncTimer = (gs.solarSyncTimer || 0) + dt;
    if (gs.solarSyncTimer >= 30) {
      gs.solarSyncTimer = 0;
      gs.earthMat.uniforms.uSunDir.value.copy(computeSubsolarDir(new Date(), 0));
    }
  }

  // Rotation & inertia (slows auto-spin gracefully when deeply zoomed into a city)
  if (!dragging) {
    if (gs.flying) {
      const k = Math.min(1, dt * 4.8);
      gs.rotY += (gs.tRotY - gs.rotY) * k;
      gs.rotX += (gs.tRotX - gs.rotX) * k;
      if (Math.abs(gs.tRotY - gs.rotY) < 0.003 && Math.abs(gs.tRotX - gs.rotX) < 0.003) gs.flying = false;
    } else if (Math.abs(gs.vRotY) > 0.00015 || Math.abs(gs.vRotX) > 0.00015) {
      gs.tRotY += gs.vRotY;
      gs.tRotX = THREE.MathUtils.clamp(gs.tRotX + gs.vRotX, -1.55, 1.55);
      const decay = Math.exp(-dt * 4.6);
      gs.vRotY *= decay; gs.vRotX *= decay;
      gs.rotY += (gs.tRotY - gs.rotY) * Math.min(1, dt * 10);
      gs.rotX += (gs.tRotX - gs.rotX) * Math.min(1, dt * 10);
    } else if (gs.autoSpin && gs.zoom < 2.2) {
      const spinSpeed = 0.056 * Math.max(0.15, 1 - (gs.zoom - 1) * 0.65);
      gs.tRotY += dt * spinSpeed;
      gs.rotY += (gs.tRotY - gs.rotY) * Math.min(1, dt * 8);
    } else {
      gs.rotY += (gs.tRotY - gs.rotY) * Math.min(1, dt * 10);
      gs.rotX += (gs.tRotX - gs.rotX) * Math.min(1, dt * 10);
    }
  } else {
    gs.flying = false;
    gs.rotY += (gs.tRotY - gs.rotY) * Math.min(1, dt * 15);
    gs.rotX += (gs.tRotX - gs.rotX) * Math.min(1, dt * 15);
  }
  gs.spin.rotation.y = gs.rotY;
  gs.tilt.rotation.x = gs.rotX;

  // Dynamic Vector HD Local Tile refresh on zoom >= 1.85x (zero blur up to 24x!)
  refreshGlobeDetailTile(gs, false);

  // Clouds drift gently and honor opts.clouds + clear automatically in hdtopo/wind or close inspection
  gs.cloudMesh.rotation.y += dt * 0.013;
  const wantClouds = gs.opts.clouds && (gs.layer === "daynight" || gs.layer === "orbits");
  const zoomCloudFade = THREE.MathUtils.clamp(1 - (gs.zoom - 2.4) / 2.6, 0, 1);
  const baseCloudOp = gs.opts.lighting === "night" ? 0.16 : (gs.layer === "orbits" ? 0.20 : 0.32);
  const targetCloudOp = wantClouds ? baseCloudOp * zoomCloudFade : 0;
  gs.cloudMat.opacity += (targetCloudOp - gs.cloudMat.opacity) * Math.min(1, dt * 6);
  gs.cloudMesh.visible = gs.cloudMat.opacity > 0.012;

  // Orbital rings & atmosphere respect independent opts switches + deep-zoom decluttering
  gs.ringGroup.rotation.y += dt * (gs.layer === "orbits" ? 0.16 : 0.05);
  const zoomRingFade = THREE.MathUtils.clamp(1 - (gs.zoom - 3.2) / 3.8, 0.08, 1);
  gs.ringGroup.visible = gs.opts.orbits && (gs.zoom < 7.0 || gs.layer === "orbits");
  const atmoZoomFade = THREE.MathUtils.clamp(1 - (gs.zoom - 2.2) / 5.5, 0.24, 1);
  gs.atmoMat.uniforms.uIntensity.value = (1.16 + 0.14 * Math.sin(time * 0.7)) * atmoZoomFade * (gs.opts.atmosphere ? 1 : 0);
  if (gs.atmo) gs.atmo.visible = gs.opts.atmosphere && gs.atmoMat.uniforms.uIntensity.value > 0.04;
  if (gs.halo) gs.halo.material.opacity = gs.opts.atmosphere ? 0.24 * atmoZoomFade : 0;
  gs.satellites.forEach(s => { s.pivot.rotation.z += s.speed * dt * (gs.layer === "orbits" ? 1.85 : 1); });

  // Wind streamlines animation
  const targetWindOp = gs.layer === "wind" ? 0.96 : 0.0;
  gs.wind.mat.opacity += (targetWindOp - gs.wind.mat.opacity) * Math.min(1, dt * 4.5);
  gs.wind.lineMat.opacity += ((gs.layer === "wind" ? 0.86 : 0.0) - gs.wind.lineMat.opacity) * Math.min(1, dt * 4.5);
  if (gs.wind.mat.opacity > 0.02) {
    const attr = gs.wind.geo.attributes.position;
    const lAttr = gs.wind.lineGeo.attributes.position;
    for (let i = 0; i < gs.wind.meta.length; i++) {
      const m = gs.wind.meta[i];
      m.lon += m.speed * dt;
      if (m.lon > 180) m.lon -= 360;
      if (m.lon < -180) m.lon += 360;
      const v = globeVec(m.lat, m.lon, m.alt);
      const tail = globeVec(m.lat, m.lon - Math.sign(m.speed) * 7.2, m.alt);
      attr.setXYZ(i, v.x, v.y, v.z);
      lAttr.setXYZ(i * 2, tail.x, tail.y, tail.z);
      lAttr.setXYZ(i * 2 + 1, v.x, v.y, v.z);
    }
    attr.needsUpdate = true;
    lAttr.needsUpdate = true;
  }

  // Arcs & zoom-adaptive jewel-sharp city beacons
  const beaconScale = 1 / Math.pow(gs.zoom, 0.5);
  if (gs.opts.orbits) {
    gs.arcs.forEach(a => {
      const u = (time * a.speed + a.offset) % 1;
      a.pulse.position.copy(a.curve.getPointAt(u));
      a.pulse.material.opacity = ((gs.layer === "orbits" ? 0.78 : 0.50) + 0.40 * Math.sin(u * Math.PI)) * Math.max(0.22, zoomRingFade);
    });
  }
  if (gs.opts.labels) {
    gs.markers.forEach(mk => {
      mk.hover += ((hoveredWork === mk.work.id ? 1 : 0) - mk.hover) * Math.min(1, dt * 9);
      const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + mk.phase);
      mk.holder.scale.setScalar(beaconScale * (1 + mk.hover * 0.48 + pulse * 0.06));
      mk.glow.material.opacity = 0.40 + 0.46 * mk.hover + 0.14 * pulse;
      mk.ring.rotation.z += dt * (0.65 + mk.hover * 2.4);
      mk.ring.material.opacity = 0.60 + 0.36 * mk.hover;
    });
  }

  // Animated tangent surface coordinate probe ring
  if (gs.probe?.active) {
    gs.probe.age += dt;
    const pScale = beaconScale * (1 + 0.1 * Math.sin(time * 4));
    gs.probe.holder.scale.setScalar(pScale);
    const wave = (gs.probe.age * 0.9) % 1;
    gs.probe.pulseRing.scale.setScalar(0.65 + wave * 2.4);
    gs.probe.pulseMat.opacity = (1 - wave) * 0.82;
  }

  // Animated personal narrative / latest commit pulse beacon
  if (gs.narrativePulse?.active) {
    gs.narrativePulse.age += dt;
    const nScale = beaconScale * (1 + 0.08 * Math.sin(time * 3.1));
    gs.narrativePulse.holder.scale.setScalar(nScale);
    const w = (gs.narrativePulse.age * 0.55) % 1;
    gs.narrativePulse.wave.scale.setScalar(0.8 + w * 3.2);
    gs.narrativePulse.waveMat.opacity = (1 - w) * 0.72;
  }

  document.body.dataset.globeTicks = String(Number(document.body.dataset.globeTicks || 0) + 1);
  document.body.dataset.globeZoom = gs.zoom.toFixed(2);
  document.body.dataset.globeDetailRenders = String(gs.detailState.renders);
}

export function setGlobeNarrativePulse(gs, lat, lon, label = "") {
  if (!gs?.narrativePulse) return false;
  const pos = globeVec(lat, lon, gs.R * 1.014);
  gs.narrativePulse.holder.position.copy(pos);
  gs.narrativePulse.holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), pos.clone().normalize());
  gs.narrativePulse.holder.visible = true;
  gs.narrativePulse.active = true;
  gs.narrativePulse.lat = lat;
  gs.narrativePulse.lon = lon;
  gs.narrativePulse.label = label;
  return true;
}

export function disposeGlobeWorld(gs) {
  if (!gs) return;
  const tex = gs.textures;
  if (tex) {
    tex.map?.dispose?.();
    tex.bump?.dispose?.();
    tex.night?.dispose?.();
    tex.clouds?.dispose?.();
    tex.detailMap?.dispose?.();
    tex.detailBump?.dispose?.();
  }
  const disposeObj = obj => {
    if (!obj) return;
    obj.traverse?.(child => {
      child.geometry?.dispose?.();
      if (Array.isArray(child.material)) child.material.forEach(m => m?.dispose?.());
      else child.material?.dispose?.();
    });
  };
  disposeObj(gs.group);
  disposeObj(gs.halo);
  disposeObj(gs.neb1);
  disposeObj(gs.neb2);
}
