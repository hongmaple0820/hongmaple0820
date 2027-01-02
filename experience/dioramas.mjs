// 3A Non-destructive seasonal dioramas & curl-wind bokeh particle field.
// Inspired by holiday-engine/public/v38-cinema-3d.js:
//   · Christmas: undulating dual-ribbon Aurora Borealis
//   · Spring: suspended silk palace lanterns with two-segment pendulum tassels
//   · Mid-Autumn: rising Kongming sky lanterns on gentle thermal updrafts
//   · Dragon Boat: floating multi-petal lotus river lanterns
//   · New Year / National Day: feathered skyline searchlight cones
//   · Universal: curl-wind bokeh particles that react to pointer gusts and firework shockwaves.

import * as THREE from "three";

const rand = (a, b) => a + Math.random() * (b - a);

function makeBokehTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.28, "rgba(255,255,255,0.75)");
  g.addColorStop(0.65, "rgba(255,255,255,0.18)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeSilkLanternTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d");
  const bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, "#9b1410"); bg.addColorStop(0.35, "#df2b1f");
  bg.addColorStop(0.55, "#ff5c35"); bg.addColorStop(0.8, "#c81e16"); bg.addColorStop(1, "#7a0d0a");
  g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(72,10,6,0.45)"; g.lineWidth = 3;
  for (let x = 0; x < 256; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  g.fillStyle = "rgba(255,214,118,0.28)"; g.fillRect(0, 114, 256, 28);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeBeamTex() {
  const c = document.createElement("canvas"); c.width = 64; c.height = 256;
  const g = c.getContext("2d");
  const gr = g.createLinearGradient(0, 256, 0, 0);
  gr.addColorStop(0, "rgba(255,255,255,0)");
  gr.addColorStop(0.15, "rgba(255,255,255,0.62)");
  gr.addColorStop(0.55, "rgba(255,255,255,0.2)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeAuroraTex() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 128;
  const g = c.getContext("2d");
  const vg = g.createLinearGradient(0, 128, 0, 0);
  vg.addColorStop(0, "rgba(255,255,255,0)");
  vg.addColorStop(0.24, "rgba(255,255,255,0.72)");
  vg.addColorStop(0.62, "rgba(255,255,255,0.28)");
  vg.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = vg; g.fillRect(0, 0, 256, 128);
  const hg = g.createLinearGradient(0, 0, 256, 0);
  hg.addColorStop(0, "rgba(0,0,0,1)");
  hg.addColorStop(0.2, "rgba(0,0,0,0)");
  hg.addColorStop(0.8, "rgba(0,0,0,0)");
  hg.addColorStop(1, "rgba(0,0,0,1)");
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = hg; g.fillRect(0, 0, 256, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildAurora(group, updaters, beamTex) {
  [[3.8, -8.2, 0x5cf2c8, 0], [4.6, -9.4, 0x7ea8ff, 1.9]].forEach(([yBase, zBase, col, phase]) => {
    const geo = new THREE.PlaneGeometry(24, 3.8, 42, 1);
    const mat = new THREE.MeshBasicMaterial({
      map: beamTex, color: col, transparent: true, opacity: 0.2,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
    });
    const m = new THREE.Mesh(geo, mat);
    m.position.set(0, yBase, zBase); m.rotation.x = 0.22;
    group.add(m);
    const base = Float32Array.from(geo.attributes.position.array);
    updaters.push(t => {
      const arr = geo.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        const bx = base[i];
        arr[i + 1] = base[i + 1] + Math.sin(bx * 0.34 + t * 0.65 + phase) * 0.55;
        arr[i + 2] = base[i + 2] + Math.cos(bx * 0.28 + t * 0.48 + phase) * 0.6;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = 0.16 + Math.sin(t * 0.72 + phase) * 0.05;
    });
  });
}

function buildPalaceLanterns(group, updaters, mobile, textures) {
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8b84b, metalness: 0.82, roughness: 0.24, emissive: 0x6e4409, emissiveIntensity: 0.35 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2b1f18, metalness: 0.72, roughness: 0.36 });
  const silkTex = makeSilkLanternTexture();
  textures.push(silkTex);
  const silkMat = new THREE.MeshStandardMaterial({ map: silkTex, color: 0xe63327, emissive: 0xff5228, emissiveIntensity: 0.92, roughness: 0.5 });
  const coords = mobile ? [[-2.4, 3.3, -3.5], [2.4, 3.3, -3.5]] : [[-5.6, 3.2, -3.2], [5.8, 3.2, -3.2], [-3.8, 3.8, -5.0], [4.0, 3.8, -5.0]];
  coords.forEach(([x, y, z], idx) => {
    const pivot = new THREE.Group(); pivot.position.set(x, y + 1.5, z);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.2, 6), goldMat);
    cord.position.y = -0.6; pivot.add(cord);
    const body = new THREE.Group(); body.position.y = -1.5;
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 16), silkMat);
    shell.scale.set(1.08, 0.86, 1.08); body.add(shell);
    const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 0.09, 14), darkMat); capT.position.y = 0.32; body.add(capT);
    const capB = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.09, 14), darkMat); capB.position.y = -0.32; body.add(capB);
    const tasselPivot = new THREE.Group(); tasselPivot.position.y = -0.36;
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.044, 0.48, 10), goldMat); tassel.position.y = -0.26; tasselPivot.add(tassel);
    body.add(tasselPivot); pivot.add(body); group.add(pivot);
    const phase = idx * 1.4;
    updaters.push(t => {
      const swing = Math.sin(t * 0.95 + phase) * 0.07;
      pivot.rotation.z = swing;
      tasselPivot.rotation.z = -swing * 0.55 + Math.sin(t * 1.9 + phase - 0.6) * 0.06;
    });
  });
}

function buildSkyLanterns(group, updaters, mobile) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xffc066, emissive: 0xff8624, emissiveIntensity: 1.25, roughness: 0.55, transparent: true, opacity: 0.92 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.6 });
  const count = mobile ? 9 : 16;
  for (let i = 0; i < count; i++) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.28, 8), mat));
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 8), rimMat); rim.position.y = -0.14; g.add(rim);
    const bx = rand(-9, 9), bz = rand(-8, -2.6), speed = rand(0.18, 0.34), phase = rand(0, 6.28);
    g.position.set(bx, rand(-1.2, 6.2), bz);
    group.add(g);
    updaters.push((t, dt) => {
      g.position.y += speed * dt;
      if (g.position.y > 6.8) g.position.y = -1.4;
      g.position.x = bx + Math.sin(t * 0.45 + phase) * 0.55;
      g.rotation.y = t * 0.35 + phase;
    });
  }
}

function buildLotusLanterns(group, updaters, mobile) {
  const petalMat = new THREE.MeshStandardMaterial({ color: 0xffe6a8, emissive: 0xff9e44, emissiveIntensity: 0.88, roughness: 0.42 });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xfff6d0, toneMapped: false });
  const count = mobile ? 6 : 10;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const r = 3.2 + (i % 3) * 1.15;
    const lotus = new THREE.Group();
    for (let p = 0; p < 6; p++) {
      const pa = (p / 6) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.17, 4), petalMat);
      petal.position.set(Math.cos(pa) * 0.085, 0.04, Math.sin(pa) * 0.085);
      petal.rotation.z = -Math.cos(pa) * 0.65; petal.rotation.x = Math.sin(pa) * 0.65;
      lotus.add(petal);
    }
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), flameMat); flame.position.y = 0.08; lotus.add(flame);
    lotus.position.set(Math.cos(a) * r, -0.82, Math.sin(a) * r * 0.65 - 1.2);
    group.add(lotus);
    updaters.push(t => {
      const ang = a + t * 0.12;
      lotus.position.x = Math.cos(ang) * r;
      lotus.position.z = Math.sin(ang) * r * 0.65 - 1.2;
      lotus.position.y = -0.82 + Math.sin(t * 2.1 + i * 1.1) * 0.05;
      flame.scale.setScalar(0.9 + Math.sin(t * 8.5 + i * 2.2) * 0.15);
    });
  }
}

function buildSearchlights(group, updaters, beamTex, mobile, colorHex) {
  const count = mobile ? 4 : 6;
  for (let i = 0; i < count; i++) {
    const pivot = new THREE.Group();
    const x = -8.5 + (i / (count - 1)) * 17;
    pivot.position.set(x, -1.45, -7.2 - (i % 2) * 1.8);
    const geo = new THREE.ConeGeometry(1.15, 14.5, 20, 1, true);
    geo.translate(0, 7.25, 0);
    const mat = new THREE.MeshBasicMaterial({
      map: beamTex, color: i % 2 === 0 ? 0xffe29a : colorHex,
      transparent: true, opacity: 0.068, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
    });
    pivot.add(new THREE.Mesh(geo, mat));
    group.add(pivot);
    const phase = i * 1.2;
    updaters.push(t => {
      pivot.rotation.z = Math.sin(t * 0.34 + phase) * 0.36;
      pivot.rotation.x = Math.cos(t * 0.22 + phase) * 0.12;
      mat.opacity = 0.052 + Math.sin(t * 0.9 + phase) * 0.022;
    });
  }
}

export function createDiorama(root, theme) {
  const mobile = innerWidth < 700;
  const group = new THREE.Group();
  root.add(group);
  const updaters = [];
  const textures = [];

  if (theme.kind === "christmas") {
    const auroraTex = makeAuroraTex();
    textures.push(auroraTex);
    buildAurora(group, updaters, auroraTex);
  } else if (theme.kind === "spring") buildPalaceLanterns(group, updaters, mobile, textures);
  else if (theme.kind === "moon") buildSkyLanterns(group, updaters, mobile);
  else if (theme.kind === "boat") buildLotusLanterns(group, updaters, mobile);
  else if (theme.kind === "fireworks" || theme.kind === "flag") {
    const beamTex = makeBeamTex();
    textures.push(beamTex);
    buildSearchlights(group, updaters, beamTex, mobile, theme.kind === "flag" ? 0xffb85c : 0x9ec9ff);
  }

  // Universal curl-wind bokeh field responding to pointer gusts & firework shockwaves.
  const count = mobile ? 72 : 148;
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const c1 = new THREE.Color(theme.accent);
  const c2 = new THREE.Color(theme.leaf2);
  const meta = [];
  for (let i = 0; i < count; i++) {
    pos[i * 3] = rand(-11, 11); pos[i * 3 + 1] = rand(-1.2, 6.8); pos[i * 3 + 2] = rand(-7.5, 2.5);
    const pick = i % 2 ? c1 : c2;
    col[i * 3] = pick.r; col[i * 3 + 1] = pick.g; col[i * 3 + 2] = pick.b;
    meta.push({ vx: rand(-0.1, 0.1), vy: rand(-0.08, 0.08), vz: rand(-0.06, 0.06), phase: rand(0, 6.28), mass: rand(0.65, 1.35) });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const bokehTex = makeBokehTexture();
  textures.push(bokehTex);
  const windPts = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.24, map: bokehTex, vertexColors: true, transparent: true, opacity: 0.56,
    depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true
  }));
  windPts.frustumCulled = false;
  group.add(windPts);

  return {
    group, updaters, textures,
    wind: { count, pos, geo, meta, shockPower: 0, shockOrigin: new THREE.Vector3(0, 2.5, -2) }
  };
}

export function triggerDioramaShock(diorama, point, power = 1) {
  if (!diorama?.wind) return;
  diorama.wind.shockOrigin.copy(point);
  diorama.wind.shockPower = Math.min(2.6, diorama.wind.shockPower + 1.2 * power);
}

export function updateDiorama(diorama, dt, time, windVec) {
  if (!diorama) return;
  for (const fn of diorama.updaters) fn(time, dt);
  const w = diorama.wind;
  if (!w) return;
  const drag = Math.exp(-dt * 2.2);
  for (let i = 0; i < w.count; i++) {
    const m = w.meta[i];
    const p = i * 3;
    let x = w.pos[p], y = w.pos[p + 1], z = w.pos[p + 2];
    if (w.shockPower > 0.03) {
      const dx = x - w.shockOrigin.x, dy = y - w.shockOrigin.y, dz = z - w.shockOrigin.z;
      const d2 = dx * dx + dy * dy + dz * dz + 1.2;
      const push = (w.shockPower * 2.8 * dt) / d2;
      m.vx += dx * push; m.vy += dy * push; m.vz += dz * push;
    }
    const swirlX = Math.sin(y * 0.72 + time * 0.65 + m.phase) * 0.38;
    const swirlY = Math.cos(x * 0.54 + time * 0.5 + m.phase) * 0.2;
    m.vx = (m.vx + (windVec.x * 0.8 + swirlX) * dt / m.mass) * drag;
    m.vy = (m.vy + (0.04 + swirlY + windVec.z * 0.35) * dt / m.mass) * drag;
    m.vz = (m.vz + windVec.z * 0.2 * dt / m.mass) * drag;
    x += m.vx * dt * 1.4; y += m.vy * dt * 1.4; z += m.vz * dt * 1.4;
    if (x > 11.5) x = -11.5; else if (x < -11.5) x = 11.5;
    if (y > 7.2) y = -1.2; else if (y < -1.2) y = 7.2;
    if (z > 3) z = -8; else if (z < -8) z = 3;
    w.pos[p] = x; w.pos[p + 1] = y; w.pos[p + 2] = z;
  }
  w.geo.attributes.position.needsUpdate = true;
  w.shockPower *= Math.exp(-dt * 4.2);
}
