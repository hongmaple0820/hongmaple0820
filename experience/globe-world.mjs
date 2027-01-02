// Ultra-HD 4K Hand-Turned Physical Earth & Day/Night Globe ("鸿枫星球").
// Inspired by MapleSky's Time Globe, NASA Blue Marble & CesiumJS multi-tier LOD:
//   · 4096×2048 procedural physical cartography (desktop) with bathymetric continental shelves,
//     organic terrain micro-grain, 11 biome relief patches, 15 mountain ranges with snow crests,
//     22 smooth spline rivers, 18 lakes, 32 national borders & 55 metropolitan hubs
//   · 2048×1024 elevation bump + water-specular + border detail map driving real-time GLSL
//     tangent-space relief hillshading, sunlit ocean/river glints & Rayleigh/Mie twilight scattering
//   · 2048×1024 ISS-style golden night city lights with inter-city highway corridors
//   · Four live layers: daynight (昼夜实景) · hdtopo (山川地貌) · orbits (星轨航线) · wind (大气风场)
//   · Extreme 1.0x -> 12.0x city-level zoom, ±85° polar-free 360° spin, horizon tilt, surface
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
import { WORKS } from "./works-data.mjs";

export const GLOBE_MIN_ZOOM = 1.0;
export const GLOBE_MAX_ZOOM = 24.0;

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

// Fast deterministic terrain micro-grain tile so 8x-12x city zooms feel organic and high-res.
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
    d[i + 3] = Math.round(Math.abs(n - 0.5) * 34);
  }
  tg.putImageData(img, 0, 0);
  return ctx.createPattern(tile, "repeat");
}

function createGlobeTextures(renderer, mobile) {
  const maxTex = renderer?.capabilities?.maxTextureSize || 4096;
  const W = !mobile && maxTex >= 4096 ? 4096 : 2048;
  const H = W / 2;
  const S = W / 2048; // scale factor (2.0 on 4K desktop, 1.0 on 2K mobile)

  // 1. Albedo Canvas (Physical Earth)
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");

  // 2. Bump (R = elevation, G = water specular mask, B = borders/tectonic detail)
  const BW = Math.min(2048, W), BH = BW / 2, BS = BW / 2048;
  const bc = document.createElement("canvas"); bc.width = BW; bc.height = BH;
  const bg = bc.getContext("2d");
  bg.fillStyle = "rgb(0, 255, 0)"; // ocean: elev=0, water=255, detail=0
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
    g.fillStyle = `rgba(128,214,255,${(0.014 + wave * 0.022).toFixed(3)})`;
    g.fillRect(0, y, W, (3 + wave * 12) * S);
  }
  // Subtle bathymetric tectonic ridges in ocean floor
  g.save();
  g.strokeStyle = "rgba(74, 172, 232, 0.16)";
  g.lineWidth = 10 * S;
  g.lineCap = "round";
  for (const bnd of TECTONIC_BOUNDARIES) {
    drawSmoothPolyline(g, bnd.pts, W, H);
    g.stroke();
  }
  g.restore();

  // Clean cartographic graticule (every 15 deg)
  for (let lon = -180; lon <= 180; lon += 15) {
    const x = (lon + 180) / 360 * W;
    g.strokeStyle = lon % 30 === 0 ? "rgba(195,235,255,0.13)" : "rgba(195,235,255,0.055)";
    g.lineWidth = (lon % 30 === 0 ? 1.1 : 0.7) * S;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke();
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = (90 - lat) / 180 * H;
    const isEq = lat === 0;
    const isTropic = Math.abs(lat) === 30 || Math.abs(lat) === 60;
    g.strokeStyle = isEq ? "rgba(218,246,255,0.28)" : isTropic ? "rgba(195,235,255,0.13)" : "rgba(195,235,255,0.055)";
    g.lineWidth = (isEq ? 1.6 : 0.9) * S;
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
  }

  // --- Landmasses with 3-Pass Bathymetric Coastal Shelf Glow ---
  const BIOME = {
    temperate: "#4fb484",
    tropical: "#35ae74",
    arid: "#d8b97e",
    boreal: "#5e9e8e",
    polar: "#eaf3fb"
  };

  const traceCont = (ctx, cont, w, h) => {
    ctx.beginPath();
    cont.pts.forEach(([lon, lat], i) => {
      const x = (lon + 180) / 360 * w;
      const y = (90 - lat) / 180 * h;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.closePath();
  };

  // Pass 1: Coastal shelf glow under all landmasses
  for (const cont of CONTINENTS) {
    traceCont(g, cont, W, H);
    g.save();
    g.lineJoin = "round";
    g.strokeStyle = "rgba(42, 186, 240, 0.22)"; g.lineWidth = 22 * S; g.stroke();
    g.strokeStyle = "rgba(86, 224, 255, 0.34)"; g.lineWidth = 10 * S; g.stroke();
    g.restore();
  }

  // Pass 2: Base continent fill + bump lowland elevation (R=68, G=0)
  const grain = createTerrainGrainPattern(g);
  for (const cont of CONTINENTS) {
    traceCont(g, cont, W, H);
    let minY = H, maxY = 0;
    for (const [, lat] of cont.pts) {
      const y = (90 - lat) / 180 * H;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const shade = g.createLinearGradient(0, minY, 0, maxY);
    shade.addColorStop(0, "rgba(255,255,255,0.22)");
    shade.addColorStop(0.5, "rgba(255,255,255,0)");
    shade.addColorStop(1, "rgba(8,24,18,0.22)");
    g.fillStyle = BIOME[cont.biome] || BIOME.temperate;
    g.fill();
    g.fillStyle = shade;
    g.fill();
    if (grain) {
      g.save(); g.clip(); g.fillStyle = grain; g.fillRect(0, minY, W, maxY - minY); g.restore();
    }
    g.strokeStyle = cont.biome === "polar" ? "rgba(240,250,255,0.9)" : "rgba(204,244,232,0.82)";
    g.lineWidth = 1.6 * S;
    g.stroke();

    // Bump map land base
    traceCont(bg, cont, BW, BH);
    bg.fillStyle = cont.biome === "polar" ? "rgb(112, 0, 0)" : "rgb(68, 0, 0)";
    bg.fill();
  }

  // --- Biome & Elevation Relief Patches (Plateaus, Deserts, Rainforests, Taiga) ---
  const PATCH_STYLE = {
    plateau: { fill: "rgba(182, 148, 108, 0.72)", bump: "rgb(142, 0, 0)" },
    desert: { fill: "rgba(226, 192, 128, 0.70)", bump: "rgb(92, 0, 0)" },
    rainforest: { fill: "rgba(28, 134, 82, 0.72)", bump: "rgb(74, 0, 0)" },
    taiga: { fill: "rgba(44, 104, 88, 0.62)", bump: "rgb(80, 0, 0)" },
    steppe: { fill: "rgba(148, 174, 108, 0.52)", bump: "rgb(82, 0, 0)" }
  };
  for (const patch of BIOME_RELIEF_PATCHES) {
    const st = PATCH_STYLE[patch.kind] || PATCH_STYLE.plateau;
    g.save();
    g.filter = `blur(${Math.round(5 * S)}px)`;
    traceCont(g, patch, W, H);
    g.fillStyle = st.fill;
    g.fill();
    g.restore();

    bg.save();
    bg.filter = `blur(${Math.round(4 * BS)}px)`;
    traceCont(bg, patch, BW, BH);
    bg.fillStyle = st.bump;
    bg.fill();
    bg.restore();
  }

  // --- 15 Major Mountain Ranges: Multi-Pass Hypsometric Ridges + Alpine Snow Crests + Bump Heights ---
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const mt of WORLD_MOUNTAIN_RANGES) {
    const e = mt.elev || 0.7;
    // Broad foothill relief shadow
    drawSmoothPolyline(g, mt.pts, W, H);
    g.strokeStyle = "rgba(86, 62, 42, 0.56)";
    g.lineWidth = (11 + e * 12) * S;
    g.stroke();

    // Ochre/stone highland slope
    g.strokeStyle = "rgba(162, 132, 98, 0.68)";
    g.lineWidth = (6 + e * 6.5) * S;
    g.stroke();

    // Crisp sunlit snow-capped alpine crest
    g.strokeStyle = e >= 0.75 ? "rgba(250, 250, 246, 0.88)" : "rgba(232, 224, 206, 0.65)";
    g.lineWidth = (2.0 + e * 2.4) * S;
    g.stroke();

    // Peak triangle marker
    const px = (mt.peakLon + 180) / 360 * W;
    const py = (90 - mt.peakLat) / 180 * H;
    const sz = (3.8 + e * 2.6) * S;
    g.fillStyle = "#fff9e6";
    g.beginPath();
    g.moveTo(px, py - sz);
    g.lineTo(px + sz * 0.85, py + sz * 0.7);
    g.lineTo(px - sz * 0.85, py + sz * 0.7);
    g.closePath();
    g.fill();

    // Bump height ridge (drives real-time GLSL hillshading!)
    bg.save();
    bg.lineCap = "round";
    bg.lineJoin = "round";
    bg.filter = `blur(${Math.round(3 * BS)}px)`;
    drawSmoothPolyline(bg, mt.pts, BW, BH);
    const hBase = Math.round(135 + e * 70);
    bg.strokeStyle = `rgb(${hBase}, 0, 0)`;
    bg.lineWidth = (12 + e * 10) * BS;
    bg.stroke();
    bg.filter = "none";
    const hPeak = Math.min(255, Math.round(185 + e * 70));
    bg.strokeStyle = `rgb(${hPeak}, 0, 0)`;
    bg.lineWidth = (4 + e * 3.5) * BS;
    bg.stroke();
    bg.restore();
  }
  g.restore();

  // --- 22 Major World Rivers (Valley Green Glow + Luminous Sapphire Watercourses + Water Specular) ---
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  for (const rv of WORLD_RIVERS) {
    // Lush river valley halo
    drawSmoothPolyline(g, rv.pts, W, H);
    g.strokeStyle = "rgba(42, 168, 120, 0.34)";
    g.lineWidth = 5.5 * S;
    g.stroke();

    // Crisp sapphire river channel
    g.strokeStyle = "rgba(66, 206, 255, 0.92)";
    g.lineWidth = 2.2 * S;
    g.stroke();

    // Bright center reflection line
    g.strokeStyle = "rgba(196, 244, 255, 0.65)";
    g.lineWidth = 0.85 * S;
    g.stroke();

    // Mark rivers in Bump map's Green water specular channel + slight valley dip
    bg.save();
    bg.lineCap = "round";
    drawSmoothPolyline(bg, rv.pts, BW, BH);
    bg.strokeStyle = "rgb(48, 220, 0)";
    bg.lineWidth = 2.4 * BS;
    bg.stroke();
    bg.restore();
  }
  g.restore();

  // --- 18 Major Lakes ---
  g.save();
  for (const lk of WORLD_LAKES) {
    const lx = (lk.lon + 180) / 360 * W;
    const ly = (90 - lk.lat) / 180 * H;
    const rx = Math.max(2.2 * S, (lk.rx / 360) * W);
    const ry = Math.max(1.8 * S, (lk.ry / 180) * H);
    g.fillStyle = "rgba(38, 198, 242, 0.9)";
    g.strokeStyle = "rgba(196, 242, 255, 0.88)";
    g.lineWidth = 1.0 * S;
    g.beginPath(); g.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke();

    bg.fillStyle = "rgb(40, 240, 0)";
    bg.beginPath();
    bg.ellipse((lk.lon + 180) / 360 * BW, (90 - lk.lat) / 180 * BH, Math.max(1.5, (lk.rx / 360) * BW), Math.max(1.2, (lk.ry / 180) * BH), 0, 0, Math.PI * 2);
    bg.fill();
  }
  g.restore();

  // --- 32 National & Regional Borders (Subtle on Day Map, Sharp in Bump Blue Channel for hdtopo boost) ---
  g.save();
  g.strokeStyle = "rgba(255, 242, 206, 0.42)";
  g.lineWidth = 1.15 * S;
  g.setLineDash([4 * S, 3 * S]);
  for (const border of COUNTRY_BORDERS) {
    drawSmoothPolyline(g, border, W, H);
    g.stroke();
  }
  g.restore();

  bg.save();
  bg.globalCompositeOperation = "lighter";
  bg.strokeStyle = "rgb(0, 0, 220)";
  bg.lineWidth = 1.4 * BS;
  for (const border of COUNTRY_BORDERS) {
    drawSmoothPolyline(bg, border, BW, BH);
    bg.stroke();
  }
  bg.restore();

  // --- Daytime Metropolitan Urban Dots (Crisp When Zoomed 6x-12x Into Cities!) ---
  g.save();
  const allUrban = [
    ...GLOBE_CITIES.map(x => ({ lat: x.lat, lon: x.lon, big: true })),
    ...WORLD_CITIES.map(x => ({ lat: x.lat, lon: x.lon, big: false }))
  ];
  for (const u of allUrban) {
    const ux = (u.lon + 180) / 360 * W;
    const uy = (90 - u.lat) / 180 * H;
    const r = (u.big ? 3.2 : 2.1) * S;
    const ug = g.createRadialGradient(ux, uy, 0, ux, uy, r * 3.0);
    ug.addColorStop(0, u.big ? "rgba(255, 232, 168, 0.78)" : "rgba(255, 236, 190, 0.55)");
    ug.addColorStop(0.5, "rgba(240, 198, 128, 0.22)");
    ug.addColorStop(1, "rgba(240, 198, 128, 0)");
    g.fillStyle = ug;
    g.beginPath(); g.arc(ux, uy, r * 3.0, 0, Math.PI * 2); g.fill();
    g.fillStyle = u.big ? "#fff4d2" : "rgba(255,244,216,0.85)";
    g.beginPath(); g.arc(ux, uy, r * 0.55, 0, Math.PI * 2); g.fill();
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

  // Inter-city glowing highway corridors
  ng.save();
  ng.lineCap = "round";
  ng.strokeStyle = "rgba(255, 186, 92, 0.45)";
  ng.lineWidth = 2.6;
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
    const coreR = (9 + power * 9);
    const coreG = ng.createRadialGradient(x, y, 0, x, y, coreR);
    coreG.addColorStop(0, "rgba(255,248,214,1)");
    coreG.addColorStop(0.32, "rgba(255,200,104,0.78)");
    coreG.addColorStop(1, "rgba(255,140,48,0)");
    ng.fillStyle = coreG; ng.fillRect(x - coreR, y - coreR, coreR * 2, coreR * 2);
    // Radiating suburban spokes
    for (let k = 0; k < 10; k++) {
      const ang = (k / 10) * Math.PI * 2 + (lat * 0.13);
      const dist = 3 + ((k * 37) % 14) * power;
      const px = x + Math.cos(ang) * dist;
      const py = y + Math.sin(ang) * dist * 0.72;
      const rr = 2.4 + (k % 4) * 1.4;
      const rg = ng.createRadialGradient(px, py, 0, px, py, rr);
      rg.addColorStop(0, "rgba(255,234,168,0.88)");
      rg.addColorStop(0.5, "rgba(255,174,82,0.36)");
      rg.addColorStop(1, "rgba(255,140,48,0)");
      ng.fillStyle = rg; ng.fillRect(px - rr, py - rr, rr * 2, rr * 2);
    }
  }
  const night = new THREE.CanvasTexture(n);
  night.colorSpace = THREE.SRGBColorSpace;
  night.wrapS = THREE.RepeatWrapping;
  night.anisotropy = aniso;

  // --- 4. Swirling Weather Clouds ---
  const cl = document.createElement("canvas"); cl.width = 2048; cl.height = 1024;
  const cg = cl.getContext("2d");
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 2048;
    const y = Math.random() * 1024;
    const r = 28 + Math.random() * 105;
    const rg = cg.createRadialGradient(x, y, 0, x, y, r);
    const a = 0.055 + Math.random() * 0.15;
    rg.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`);
    rg.addColorStop(0.55, `rgba(240,248,255,${(a * 0.45).toFixed(3)})`);
    rg.addColorStop(1, "rgba(255,255,255,0)");
    cg.fillStyle = rg;
    cg.save();
    cg.translate(x, y);
    cg.rotate((Math.random() - 0.5) * 0.45);
    cg.beginPath(); cg.ellipse(0, 0, r * 2.1, r * 0.46, 0, 0, Math.PI * 2); cg.fill();
    cg.restore();
  }
  const clouds = new THREE.CanvasTexture(cl);
  clouds.wrapS = THREE.RepeatWrapping;
  clouds.anisotropy = aniso;

  return { map, bump, night, clouds };
}

function createEarthShader(textures) {
  const sunDir = computeSubsolarDir(new Date(), 0);
  return new THREE.ShaderMaterial({
    uniforms: {
      uDayMap: { value: textures.map },
      uBumpMap: { value: textures.bump },
      uNightMap: { value: textures.night },
      uSunDir: { value: sunDir },
      uMode: { value: 0.0 }, // 0 = daynight, 1 = orbits, 2 = wind, 3 = hdtopo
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
      uniform vec3 uSunDir;
      uniform float uMode;
      uniform float uZoom;
      varying vec2 vUv;
      varying vec3 vObjNormal;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;

      // Infinite-resolution GPU procedural spherical micro-detail so 8x-18x city zooms stay crisp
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
        v += 0.55 * vnoise(p); p *= 2.07;
        v += 0.30 * vnoise(p); p *= 2.03;
        v += 0.15 * vnoise(p);
        return v;
      }

      void main() {
        vec3 dayCol = texture2D(uDayMap, vUv).rgb;
        vec3 bumpSample = texture2D(uBumpMap, vUv).rgb;
        vec3 nightCol = texture2D(uNightMap, vUv).rgb;

        float hC = bumpSample.r;
        float waterMask = bumpSample.g;
        float borderMask = bumpSample.b;

        // Analytical UV finite-difference relief normal perturbation + GPU micro-fBm detail on close-up
        vec2 texel = vec2(1.0 / 2048.0, 1.0 / 1024.0);
        float hR = texture2D(uBumpMap, vUv + vec2(texel.x, 0.0)).r;
        float hU = texture2D(uBumpMap, vUv + vec2(0.0, texel.y)).r;
        float zoomDetail = clamp((uZoom - 1.8) / 6.0, 0.0, 1.0);
        vec3 N = normalize(vObjNormal);
        float micro = (fbm3(N * 58.0) - 0.5) * zoomDetail * (1.0 - waterMask * 0.72);
        float microFine = (vnoise(N * 170.0) - 0.5) * zoomDetail * (0.4 + hC * 0.9);
        float reliefGain = (uMode > 2.5 ? 6.4 : 3.8) * (1.0 + clamp((uZoom - 1.0) * 0.12, 0.0, 1.2));
        vec3 upRef = abs(N.y) < 0.98 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
        vec3 T = normalize(cross(upRef, N));
        vec3 B = cross(N, T);
        vec3 reliefN = normalize(N - T * ((hR - hC) * reliefGain + microFine * 0.24) - B * ((hU - hC) * reliefGain - micro * 0.28));

        // Modulate daytime albedo subtly with crisp terrain/water micro-grain at city zoom
        dayCol *= (1.0 + micro * 0.16 + microFine * 0.07);

        vec3 sun = normalize(uSunDir);
        float ndlSmooth = dot(N, sun);
        float ndlRelief = dot(reliefN, sun);
        float dayMix = smoothstep(-0.20, 0.22, ndlSmooth);
        float twilight = exp(-pow(ndlSmooth * 4.5, 2.0));
        float fresnel = pow(1.0 - max(0.0, dot(normalize(vViewNormal), normalize(vViewDir))), 2.35);

        // Specular glint over oceans, lakes & major rivers
        float spec = pow(max(0.0, ndlRelief), 14.0) * waterMask * 0.42;

        // Rich physical day hemisphere with directional mountain shading
        float hillshade = mix(0.62 + 0.72 * max(0.0, ndlRelief), 0.76 + 0.56 * max(0.0, ndlRelief), waterMask);
        vec3 dayBase = dayCol * hillshade + vec3(0.56, 0.86, 1.0) * spec;

        // Night hemisphere: deep cobalt indigo + warm ISS golden metropolitan lights + urban micro-grid sparkle
        float cityGrid = (0.78 + 0.44 * vnoise(N * 240.0)) * mix(1.0, 1.35, zoomDetail);
        vec3 nightBase = dayCol * 0.38 + vec3(0.025, 0.075, 0.17) + nightCol * vec3(1.26, 0.98, 0.66) * (1.95 * cityGrid);

        vec3 color = mix(nightBase, dayBase, dayMix);

        // Golden-crimson Rayleigh/Mie sunset band along the real-time terminator
        color += vec3(1.0, 0.58, 0.26) * twilight * 0.42 * (1.0 - step(0.5, uMode));

        if (uMode > 2.5) {
          // Mode 3: HD Physical Topography ("山川地貌") — full daylight, boosted relief, borders & rivers
          vec3 topoSun = normalize(vec3(0.45, 0.55, 0.70));
          float topoNdl = dot(reliefN, topoSun);
          float topoShade = 0.68 + 0.58 * max(0.0, topoNdl);
          vec3 topoCol = dayCol * topoShade + vec3(0.46, 0.84, 1.0) * waterMask * 0.14;
          // Crisp golden-cream national borders become sharper as zoom deepens
          topoCol += vec3(1.0, 0.92, 0.70) * borderMask * (0.28 + clamp((uZoom - 1.0) * 0.08, 0.0, 0.45));
          color = topoCol;
        } else if (uMode > 0.5) {
          // Mode 1 (orbits) / Mode 2 (wind): sleek dark analytical telemetry globe
          vec3 darkGeo = dayCol * 0.42 + nightCol * 1.75 + vec3(0.04, 0.14, 0.29);
          darkGeo += vec3(0.45, 0.82, 1.0) * borderMask * 0.25;
          color = mix(color, darkGeo, uMode > 1.5 ? 0.76 : 0.48);
        }

        // Crisp atmospheric rim scatter (subtly softens at extreme close-up so horizon stays realistic)
        float rimFade = mix(0.74, 0.42, clamp((uZoom - 2.0) / 10.0, 0.0, 1.0));
        color += vec3(0.46, 0.84, 1.0) * fresnel * rimFade;
        gl_FragColor = vec4(color, 1.0);
      }
    `
  });
}

function buildWindStreams(spin, R, mobile) {
  const count = mobile ? 280 : 560;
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

  // Planetary pressure belt rings (ITCZ 0°, Subtropical ±30°, Subpolar ±60°)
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

    const glow = glowSprite(work.accent, mobile ? 0.78 : 1.05, 0.62);
    holder.add(glow);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.026, mobile ? 0.16 : 0.22, 6),
      new THREE.MeshBasicMaterial({ color: work.accent, transparent: true, opacity: 0.92, toneMapped: false })
    );
    stem.rotation.x = Math.PI / 2;
    stem.position.z = mobile ? 0.08 : 0.11;
    holder.add(stem);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(mobile ? 0.058 : 0.078, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xfffaf0, toneMapped: false })
    );
    core.position.z = mobile ? 0.16 : 0.22;
    holder.add(core);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(mobile ? 0.15 : 0.2, 0.015, 8, 40),
      new THREE.MeshBasicMaterial({ color: work.accent, transparent: true, opacity: 0.86, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })
    );
    ring.position.z = 0.035;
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
      const lineMat = new THREE.LineBasicMaterial({ color: work.accent, transparent: true, opacity: 0.58, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(56)), lineMat);
      spin.add(line);
      const pulse = glowSprite(work.accent, mobile ? 0.26 : 0.36, 1.0);
      spin.add(pulse);
      arcs.push({ curve, pulse, lineMat, speed: 0.22 + Math.random() * 0.12, offset: Math.random() });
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
  const pin = glowSprite(0xffdf9e, 0.52, 0.95);
  pin.position.z = 0.04;
  holder.add(pin);
  spin.add(holder);
  return { holder, ring, ringMat, pulseRing, pulseMat, active: false, lat: 0, lon: 0, age: 0 };
}

export function addGlobeWorld({ root, renderer, theme, workPickables, glowSprite }) {
  const mobile = innerWidth < 700;
  const R = mobile ? 2.45 : 3.45;
  const center = new THREE.Vector3(mobile ? 0 : 2.35, mobile ? -0.08 : 0.38, -0.35);

  const group = new THREE.Group();
  group.position.copy(center);
  root.add(group);

  const tilt = new THREE.Group();
  tilt.rotation.z = mobile ? -0.06 : -0.10;
  group.add(tilt);

  const spin = new THREE.Group();
  tilt.add(spin);

  const textures = createGlobeTextures(renderer, mobile);
  const earthMat = createEarthShader(textures);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 84), earthMat);
  earth.userData.isEarthSurface = true;
  spin.add(earth);

  const cloudMat = new THREE.MeshStandardMaterial({
    map: textures.clouds, transparent: true, opacity: 0.54, depthWrite: false, roughness: 0.95, metalness: 0, emissive: 0x26486e, emissiveIntensity: 0.35
  });
  const cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(R * 1.015, 72, 54), cloudMat);
  spin.add(cloudMesh);

  // Outer Fresnel Rayleigh atmosphere shell
  const atmoMat = new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uColor: { value: new THREE.Color(0x68c4ff) }, uPower: { value: 2.35 }, uIntensity: { value: 1.72 } },
    vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }",
    fragmentShader: "varying vec3 vN; varying vec3 vV; uniform vec3 uColor; uniform float uPower; uniform float uIntensity; void main(){ float rim=pow(1.0-abs(dot(normalize(vN),normalize(vV))),uPower); gl_FragColor=vec4(uColor*rim*uIntensity,rim*0.95); }"
  });
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.14, 64, 48), atmoMat);
  group.add(atmo);

  const halo = glowSprite(0x52b4ff, mobile ? 7.2 : 10.8, 0.42);
  halo.position.copy(center);
  root.add(halo);
  const neb1 = glowSprite(0x3a7be0, mobile ? 12 : 20, 0.22);
  neb1.position.set(center.x - 4.0, center.y + 2.8, -12);
  root.add(neb1);
  const neb2 = glowSprite(0xe07e52, mobile ? 9 : 15, 0.15);
  neb2.position.set(center.x + 4.4, center.y - 2.4, -13);
  root.add(neb2);

  // Tilted luminous orbital rings + satellites
  const ringGroup = new THREE.Group();
  group.add(ringGroup);
  const ringMats = [];
  [[1.24, 0.54, theme.leaf], [1.40, 0.36, theme.leaf2], [1.56, 0.22, 0xffffff]].forEach(([mul, op, col], i) => {
    const rMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * mul, 0.017, 8, 180), rMat);
    ring.rotation.x = Math.PI / 2.25 + i * 0.22;
    ring.rotation.y = i * 0.36;
    ringGroup.add(ring);
    ringMats.push({ mat: rMat, base: op });
  });

  const satellites = [0, 1, 2].map(i => {
    const pivot = new THREE.Group();
    pivot.rotation.x = Math.PI / 2.25 + i * 0.22;
    pivot.rotation.y = i * 1.15;
    const dot = glowSprite(i % 2 ? theme.leaf2 : theme.leaf, mobile ? 0.36 : 0.5, 1.0);
    dot.position.set(R * (1.24 + i * 0.16), 0, 0);
    pivot.add(dot);
    ringGroup.add(pivot);
    return { pivot, speed: (i % 2 ? -0.28 : 0.38) * (1 + i * 0.1) };
  });

  const { markers, arcs } = buildCityBeacons(spin, R, mobile, workPickables, glowSprite);
  const wind = buildWindStreams(spin, R, mobile);
  const probe = buildSurfaceProbe(spin, glowSprite);

  // Orient East Asia (China) squarely facing the camera on load
  const initRotY = THREE.MathUtils.degToRad(-112 - 90);
  const state = {
    group, tilt, spin, earth, cloudMesh, cloudMat, earthMat, atmo, atmoMat, halo,
    ringGroup, ringMats, satellites, markers, arcs, wind, probe, textures, R, center,
    layer: "daynight",
    zoom: 1.0, tZoom: 1.0,
    camTilt: 0.0, tCamTilt: 0.0, // Free horizon flyover tilt (0 = nadir -> 0.85 rad = dramatic orbital horizon)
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
  gs.ringMats.forEach(r => { r.mat.opacity = next === "orbits" ? Math.min(0.95, r.base * 1.8) : next === "hdtopo" ? r.base * 0.45 : r.base; });
  gs.arcs.forEach(a => { a.lineMat.opacity = next === "orbits" ? 0.92 : next === "hdtopo" ? 0.35 : 0.58; });
  if (gs.wind?.belts) gs.wind.belts.visible = next === "wind";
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
  if (!gs.solarTimelapse) gs.solarOffsetHours = 0;
  return gs.solarTimelapse;
}

export function updateGlobeWorld(gs, dt, time, hoveredWork, dragging) {
  if (!gs) return;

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
      const spinSpeed = 0.062 * Math.max(0.15, 1 - (gs.zoom - 1) * 0.65);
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

  // Clouds drift gently and clear automatically in hdtopo/wind or ultra-close city inspection
  gs.cloudMesh.rotation.y += dt * 0.014;
  const wantClouds = gs.layer === "daynight" || gs.layer === "orbits";
  const zoomCloudFade = THREE.MathUtils.clamp(1 - (gs.zoom - 3.2) / 3.5, 0, 1);
  const targetCloudOp = wantClouds ? (gs.layer === "orbits" ? 0.28 : 0.54) * zoomCloudFade : 0;
  gs.cloudMat.opacity += (targetCloudOp - gs.cloudMat.opacity) * Math.min(1, dt * 5);
  gs.cloudMesh.visible = gs.cloudMat.opacity > 0.015;

  gs.ringGroup.rotation.y += dt * (gs.layer === "orbits" ? 0.16 : 0.05);
  const zoomRingFade = THREE.MathUtils.clamp(1 - (gs.zoom - 3.5) / 4.0, 0.08, 1);
  gs.ringGroup.visible = gs.zoom < 7.5 || gs.layer === "orbits";
  gs.atmoMat.uniforms.uIntensity.value = (1.68 + 0.2 * Math.sin(time * 0.7)) * Math.max(0.65, zoomRingFade);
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
  const beaconScale = 1 / Math.pow(gs.zoom, 0.48);
  gs.arcs.forEach(a => {
    const u = (time * a.speed + a.offset) % 1;
    a.pulse.position.copy(a.curve.getPointAt(u));
    a.pulse.material.opacity = ((gs.layer === "orbits" ? 0.8 : 0.55) + 0.45 * Math.sin(u * Math.PI)) * Math.max(0.25, zoomRingFade);
  });
  gs.markers.forEach(mk => {
    mk.hover += ((hoveredWork === mk.work.id ? 1 : 0) - mk.hover) * Math.min(1, dt * 9);
    const pulse = 0.5 + 0.5 * Math.sin(time * 2.4 + mk.phase);
    mk.holder.scale.setScalar(beaconScale * (1 + mk.hover * 0.52 + pulse * 0.08));
    mk.glow.material.opacity = 0.48 + 0.46 * mk.hover + 0.16 * pulse;
    mk.ring.rotation.z += dt * (0.65 + mk.hover * 2.4);
    mk.ring.material.opacity = 0.65 + 0.35 * mk.hover;
  });

  // Animated tangent surface coordinate probe ring
  if (gs.probe?.active) {
    gs.probe.age += dt;
    const pScale = beaconScale * (1 + 0.1 * Math.sin(time * 4));
    gs.probe.holder.scale.setScalar(pScale);
    const wave = (gs.probe.age * 0.9) % 1;
    gs.probe.pulseRing.scale.setScalar(0.65 + wave * 2.4);
    gs.probe.pulseMat.opacity = (1 - wave) * 0.82;
  }

  document.body.dataset.globeTicks = String(Number(document.body.dataset.globeTicks || 0) + 1);
  document.body.dataset.globeZoom = gs.zoom.toFixed(2);
}
