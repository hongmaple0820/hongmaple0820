// Seasonal 3D world builders extracted from scene.js so every module stays focused.
// Includes: maple tree + falling leaves, New Year skyline, Christmas tree + gifts,
// Spring gate + lanterns, Lantern river + bridge, Mid-Autumn moon + clouds,
// Dragon Boat + animated river, May Day gears, National Day flag, and Works emblems.

import * as THREE from "three";

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const material = (color, roughness = 0.8, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

function mesh(geo, mat, x, y, z, group) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  group.add(o);
  return o;
}

export function createLeafTexture() {
  const size = 128, c = document.createElement("canvas"); c.width = c.height = size;
  const ctx = c.getContext("2d"); ctx.translate(size / 2, size / 2 + 4); ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  const steps = 120, rMax = size * 0.46;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * TAU, lobe = Math.abs(Math.cos(2.5 * (a - Math.PI / 2)));
    const r = rMax * (0.42 + 0.58 * Math.pow(lobe, 1.35));
    const x = Math.cos(a - Math.PI / 2) * r, y = Math.sin(a - Math.PI / 2) * r * 0.96;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.fill();
  ctx.fillRect(-2.4, size * 0.28, 4.8, size * 0.2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  return tex;
}

function mapleShape(segments = 8) {
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.48);
  shape.bezierCurveTo(-0.05, -0.3, -0.22, -0.25, -0.34, -0.34);
  shape.bezierCurveTo(-0.28, -0.18, -0.28, -0.08, -0.49, -0.13);
  shape.bezierCurveTo(-0.42, 0.03, -0.31, 0.1, -0.37, 0.29);
  shape.bezierCurveTo(-0.18, 0.25, -0.08, 0.34, 0, 0.49);
  shape.bezierCurveTo(0.08, 0.34, 0.18, 0.25, 0.37, 0.29);
  shape.bezierCurveTo(0.31, 0.1, 0.42, 0.03, 0.49, -0.13);
  shape.bezierCurveTo(0.28, -0.08, 0.28, -0.18, 0.34, -0.34);
  shape.bezierCurveTo(0.22, -0.25, 0.05, -0.3, 0, -0.48);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, segments);
}

export function buildMapleWorld({ root, fxLayer, t, leafTexture, glowSprite, pickables, fallingLeaves }) {
  const mobile = innerWidth < 700, tree = new THREE.Group();
  tree.position.set(mobile ? 2.1 : 5.4, 0, -1.2);
  tree.scale.setScalar(mobile ? 0.58 : 0.94);
  root.add(tree);
  const bark = material(0x4f382d, 0.94), barkLight = material(0x71503e, 0.88);
  let segY = 0, segX = 0, treeAnchor = null;
  for (let i = 0; i < 4; i++) {
    const h = 1.42, rTop = 0.19 - i * 0.03, rBot = 0.34 - i * 0.04;
    const seg = mesh(new THREE.CylinderGeometry(rTop, rBot, h, 12), i < 2 ? bark : barkLight, segX, segY + h / 2, 0, tree);
    seg.rotation.z = -0.06 + i * 0.045; segY += h * 0.965; segX += i % 2 ? -0.1 : 0.1;
    if (i === 1) treeAnchor = seg;
  }
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + 0.35, len = 2.35 - i * 0.07;
    const b = mesh(new THREE.CylinderGeometry(0.03, 0.105, len, 7), bark, Math.cos(a) * 0.45, 3.05 + i * 0.2, Math.sin(a) * 0.45, tree);
    b.rotation.z = 0.86 * (i % 2 ? 1 : -1); b.rotation.y = a;
  }
  const count = mobile ? 84 : 165;
  const leafMat = new THREE.MeshBasicMaterial({ map: leafTexture, transparent: true, alphaTest: 0.42, side: THREE.DoubleSide });
  const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), leafMat, count);
  const dummy = new THREE.Object3D(), c1 = new THREE.Color(t.leaf), c2 = new THREE.Color(t.leaf2), tint = new THREE.Color();
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU, rr = Math.cbrt(Math.random()), u = Math.random() * 2 - 1, sp = Math.sqrt(1 - u * u);
    dummy.position.set(Math.cos(a) * sp * rr * 3.55, 4.15 + u * rr * 2.45, Math.sin(a) * sp * rr * 2.65 - 0.7);
    dummy.rotation.set(rand(-0.95, 0.95), rand(-Math.PI, Math.PI), rand(-0.7, 0.7));
    dummy.scale.setScalar(rand(0.65, 1.32)); dummy.updateMatrix(); leaves.setMatrixAt(i, dummy.matrix);
    tint.copy(Math.random() > 0.45 ? c1 : c2).multiplyScalar(rand(0.65, 1.05)); leaves.setColorAt(i, tint);
  }
  leaves.instanceMatrix.needsUpdate = true;
  if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  tree.add(leaves);
  const inner = glowSprite(0xff9a5c, mobile ? 4.6 : 6.2, 0.14); inner.position.set(0, 4.2, -0.9); tree.add(inner);
  pickables.push({ type: "tree", object: tree });

  const geometry = mapleShape(8);
  const mats = [
    new THREE.MeshStandardMaterial({ color: t.leaf, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x24100b, emissiveIntensity: 0.2 }),
    new THREE.MeshStandardMaterial({ color: t.leaf2, roughness: 0.6, side: THREE.DoubleSide, emissive: 0x28190b, emissiveIntensity: 0.16 })
  ];
  const stemGeo = new THREE.CylinderGeometry(0.009, 0.012, 0.22, 5), stemMat = new THREE.MeshStandardMaterial({ color: 0x76513a, roughness: 1 });
  const leafCount = mobile ? 8 : 16;
  const nextX = () => mobile ? 1.8 + Math.random() * 2.4 : 2.0 + Math.random() * 9;
  for (let i = 0; i < leafCount; i++) {
    const group = new THREE.Group();
    mesh(geometry, mats[i % 2], 0, 0, 0, group).rotation.z = Math.random() * 0.5 - 0.25;
    mesh(stemGeo, stemMat, 0, -0.57, 0.012, group).rotation.z = (Math.random() - 0.5) * 0.12;
    group.position.set(nextX(), -1 + Math.random() * 9, -2.2 - Math.random() * 2.8);
    group.scale.setScalar(mobile ? 0.24 + Math.random() * 0.12 : 0.34 + Math.random() * 0.28);
    group.rotation.set((Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.5, Math.random() * Math.PI);
    root.add(group);
    fallingLeaves.push({ obj: group, speed: 0.28 + Math.random() * 0.38, drift: 0.2 + Math.random() * 0.55, phase: Math.random() * TAU, spin: (Math.random() - 0.5) * 0.8, nextX });
  }

  const burstGeo = mapleShape(6), items = [];
  for (let i = 0; i < 32; i++) {
    const m = new THREE.Mesh(burstGeo, new THREE.MeshBasicMaterial({ color: i % 2 ? t.leaf2 : t.leaf, side: THREE.DoubleSide, transparent: true, opacity: 1 }));
    m.visible = false; fxLayer.add(m);
    items.push({ mesh: m, active: false, life: 0, vel: new THREE.Vector3(), spin: new THREE.Vector3() });
  }
  return { treeState: { group: tree, shake: 0, kind: "maple" }, treeAnchor, leafBurst: { items, cursor: 0 } };
}

export function buildFireworksTown({ root, glowSprite }) {
  const mobile = innerWidth < 700, buildings = 46, dummy = new THREE.Object3D();
  const bodies = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0.16 }), buildings);
  const windows = [], low = new THREE.Color(0x131d31), high = new THREE.Color(0x315278), tint = new THREE.Color();
  for (let i = 0; i < buildings; i++) {
    const x = rand(-18, 18), h = rand(1.1, mobile ? 2.6 : 4.2), w = rand(1.05, 2.0), z = rand(-9.8, -6.5);
    dummy.position.set(x, -1.45 + h / 2, z); dummy.scale.set(w, h, 1.25); dummy.rotation.set(0, 0, 0); dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);
    tint.copy(low).lerp(high, rand(0.12, 0.72)); bodies.setColorAt(i, tint);
    const rows = Math.max(2, Math.floor(h / 0.42));
    for (let row = 0; row < rows; row++) for (let col = 0; col < 3; col++) if (Math.random() > 0.25) windows.push([x + (col - 1) * w * 0.28, -1.45 + 0.28 + row * 0.4, z + 0.64]);
  }
  bodies.instanceMatrix.needsUpdate = true; if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true; root.add(bodies);
  const winMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.14, 0.18), new THREE.MeshBasicMaterial({ color: 0xffd289, toneMapped: false }), windows.length);
  for (let i = 0; i < windows.length; i++) { dummy.position.set(windows[i][0], windows[i][1], windows[i][2]); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); winMesh.setMatrixAt(i, dummy.matrix); }
  winMesh.instanceMatrix.needsUpdate = true; winMesh.frustumCulled = false; root.add(winMesh);
  for (let i = 0; i < 10; i++) { const g = glowSprite(i % 2 ? 0xffc27a : 0xffe2a8, rand(1.6, 2.8), 0.2); g.position.set(rand(-14, 14), rand(-1.0, 0.6), -6.2); root.add(g); }
}

export function buildChristmas({ root, t, glowSprite, pickables, giftPickables, targets }) {
  const mobile = innerWidth < 700, tree = new THREE.Group();
  tree.position.set(mobile ? 1.5 : 4.2, mobile ? 0.25 : 0, -1.4); tree.scale.setScalar(mobile ? 0.62 : 0.9); root.add(tree);
  mesh(new THREE.CylinderGeometry(0.22, 0.35, 2.8, 12), material(0x6b4430, 0.9), 0, -0.1, 0, tree);
  for (let i = 0; i < 5; i++) mesh(new THREE.ConeGeometry(2.7 - i * 0.43, 2.2, 12), material(i % 2 ? 0x265544 : 0x1b4238, 0.86), 0, -0.2 + i * 0.86, 0, tree).rotation.y = i * 0.35;
  const pts = [];
  for (let i = 0; i <= 180; i++) { const p = i / 180, y = -1.05 + p * 3.55, turn = p * 3.15 * Math.PI, r = 2.35 - p * 1.62; pts.push(new THREE.Vector3(Math.cos(turn) * r, y, Math.sin(turn) * r)); }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.036, 7, false), new THREE.MeshStandardMaterial({ color: 0xe3b66f, emissive: 0x986022, emissiveIntensity: 0.72, metalness: 0.65, roughness: 0.32 }), 0, 0, 0, tree);
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), 76);
  const dummy = new THREE.Object3D(), palette = [0xffd58a, 0xffa64d, 0xfff0cc, 0xf26444];
  for (let i = 0; i < 76; i++) {
    const y = -0.82 + Math.random() * 4.5, r = (2.68 - (y + 1.05) * 0.48) * (0.82 + Math.random() * 0.16), a = Math.random() * TAU;
    dummy.position.set(Math.cos(a) * r, y, Math.sin(a) * r); dummy.scale.setScalar(0.72 + Math.random() * 0.52); dummy.updateMatrix(); bulbs.setMatrixAt(i, dummy.matrix);
    bulbs.setColorAt(i, new THREE.Color(palette[i % palette.length]));
  }
  bulbs.instanceMatrix.needsUpdate = true; if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true; tree.add(bulbs);
  for (let i = 0; i < 10; i++) { const p = i / 9, y = -0.45 + p * 4.1, r = (2.6 - (y + 1.05) * 0.47) * 0.96, a = i * 2.2; const sp = glowSprite(i % 2 ? 0xffd58a : 0xffb45e, rand(0.75, 1.15), 0.72); sp.position.set(Math.cos(a) * r, y, Math.sin(a) * r); tree.add(sp); }
  const warm = glowSprite(0xffcf8e, 7.2, 0.24); warm.position.set(0, 1.9, -0.6); tree.add(warm);
  const star = mesh(new THREE.OctahedronGeometry(0.46), new THREE.MeshStandardMaterial({ color: 0xfff3cf, emissive: 0xffc86b, emissiveIntensity: 1.55, roughness: 0.2, metalness: 0.45 }), 0, 4.55, 0, tree); targets.push({ obj: star, phase: 0, amp: 0.1 });
  const starGlow = glowSprite(0xfff0c8, 3.4, 0.9); starGlow.position.set(0, 4.55, 0); tree.add(starGlow);
  const giftColors = [0x9c3e38, 0xd3ad6b, 0x315b50];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(), size = 0.72 + (i % 2) * 0.14;
    g.position.set(-1.7 + i * 1.2, -1.28, 2.95 + (i % 2) * 0.22); tree.add(g); giftPickables.push(g);
    const boxMat = material(giftColors[i], 0.4, 0.18), ribMat = material(i === 1 ? 0x8e3d36 : 0xe8d3a8, 0.34, 0.3);
    mesh(new THREE.BoxGeometry(size, size * 0.78, size * 0.72), boxMat, 0, size * 0.39, 0, g);
    mesh(new THREE.BoxGeometry(size * 0.13, size * 0.8, size * 0.76), ribMat, 0, size * 0.39, 0, g);
    mesh(new THREE.BoxGeometry(size, size * 0.8, size * 0.12), ribMat, 0, size * 0.39, 0, g);
    mesh(new THREE.TorusGeometry(size * 0.14, 0.035, 6, 14), ribMat, 0, size * 0.84, 0, g).rotation.x = Math.PI / 2;
  }
  pickables.push({ type: "tree", object: tree });
  return { treeState: { group: tree, shake: 0, kind: "christmas" } };
}

function createFestivalLantern(color, accent, scale, glowSprite) {
  const g = new THREE.Group(); g.scale.setScalar(scale);
  const shellMat = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.08, emissive: color, emissiveIntensity: 0.48 });
  const trimMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.3, metalness: 0.62 });
  const profile = [new THREE.Vector2(0, -0.43), new THREE.Vector2(0.13, -0.4), new THREE.Vector2(0.27, -0.27), new THREE.Vector2(0.34, -0.08), new THREE.Vector2(0.34, 0.08), new THREE.Vector2(0.27, 0.27), new THREE.Vector2(0.13, 0.4), new THREE.Vector2(0, 0.43)];
  mesh(new THREE.LatheGeometry(profile, 24), shellMat, 0, 0, 0, g);
  mesh(new THREE.TorusGeometry(0.27, 0.035, 8, 24), trimMat, 0, 0.39, 0, g);
  mesh(new THREE.TorusGeometry(0.27, 0.035, 8, 24), trimMat, 0, -0.39, 0, g);
  mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 12), trimMat, 0, 0.47, 0, g);
  for (let rib = 0; rib < 8; rib++) {
    const a = rib * Math.PI / 4;
    const rod = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.68, 5), trimMat, Math.cos(a) * 0.335, 0, Math.sin(a) * 0.335, g);
    rod.rotation.z = Math.sin(a) * 0.08; rod.rotation.x = -Math.cos(a) * 0.08;
  }
  mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 6), trimMat, 0, -0.58, 0, g);
  mesh(new THREE.SphereGeometry(0.045, 8, 8), trimMat, 0, -0.75, 0, g);
  g.add(glowSprite(color, 2.0, 0.44));
  return g;
}

export function buildSpringScene({ root, t, glowSprite, targets }) {
  const mobile = innerWidth < 700;
  for (let i = 0; i < 9; i++) {
    const g = createFestivalLantern(i % 2 ? t.leaf : t.leaf2, t.accent, mobile ? 0.76 : 0.92, glowSprite);
    g.position.set((i % 3 - 1) * (mobile ? 1.8 : 2.25) + 2.5 + (Math.random() - 0.5) * 0.28, 1.35 + Math.floor(i / 3) * 1.55, -2 - Math.floor(i / 3) * 2);
    root.add(g); targets.push({ obj: g, phase: i * 0.7, amp: 0.13 });
  }
  const stone = material(0x6c3530, 0.75), gold = material(0xe0ad61, 0.42, 0.32);
  const gate = new THREE.Group(); gate.position.set(mobile ? 1.6 : 2.4, -0.15, -3.8); gate.scale.setScalar(mobile ? 0.64 : 0.88); root.add(gate);
  mesh(new THREE.BoxGeometry(0.34, 4.4, 0.5), stone, -3, 1.9, 0, gate);
  mesh(new THREE.BoxGeometry(0.34, 4.4, 0.5), stone, 3, 1.9, 0, gate);
  mesh(new THREE.BoxGeometry(7.1, 0.42, 0.8), stone, 0, 4.05, 0, gate);
  mesh(new THREE.BoxGeometry(6.3, 0.16, 0.85), gold, 0, 3.73, 0.04, gate);
  const roof = mesh(new THREE.ConeGeometry(4.1, 0.85, 4), stone, 0, 4.55, 0, gate); roof.rotation.y = Math.PI / 4; roof.scale.z = 0.62;
  for (let i = 0; i < 7; i++) {
    const x = -7 + i * 2.3, h = rand(1.2, 3);
    mesh(new THREE.BoxGeometry(1.5, h, 1.2), material(0x39252c), x, -1.45 + h / 2, -8.2, root);
    for (let k = 0; k < 3; k++) mesh(new THREE.PlaneGeometry(0.12, 0.17), new THREE.MeshBasicMaterial({ color: 0xffd58a, toneMapped: false }), x - 0.42 + k * 0.42, -1.1 + h * 0.45, -7.58, root);
  }
}

export function buildLanternFestival({ root, glowSprite, targets, driftTargets }) {
  const mobile = innerWidth < 700;
  mesh(new THREE.PlaneGeometry(42, 12, 48, 18), new THREE.MeshStandardMaterial({ color: 0x243e57, roughness: 0.24, metalness: 0.42, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }), 0, -1.28, -2, root).rotation.x = -Math.PI / 2;
  const bridge = mesh(new THREE.TorusGeometry(5.1, 0.2, 10, 64, Math.PI), material(0x8a684f, 0.42, 0.35), mobile ? 2 : 2.2, -0.72, -2.2, root); bridge.rotation.z = Math.PI; bridge.scale.setScalar(mobile ? 0.62 : 0.82);
  for (let i = 0; i < 9; i++) {
    const x = (mobile ? 1.05 : -3.2) + i * (mobile ? 0.78 : 1.42), y = 1.05 + (i % 3) * 0.82, z = -4.5 - (i % 3) * 0.65;
    const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(mobile ? 0.86 : 1); root.add(g);
    g.add(createFestivalLantern(i % 2 ? 0xf5c77b : 0xe47b55, 0xd8b47a, 0.82, glowSprite)); targets.push({ obj: g, phase: i * 0.55, amp: 0.2 });
    const refl = glowSprite(i % 2 ? 0xeab86c : 0xd76c4a, 1, 0.24); refl.position.set(x, -1.05, z + 1.7); refl.scale.set(0.55, 1.9, 1); root.add(refl);
  }
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group(); g.position.set(-11 + i * 3.1, -1.14, rand(-3.4, 0.4)); root.add(g);
    mesh(new THREE.SphereGeometry(0.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd58a, toneMapped: false }), 0, 0.02, 0, g).scale.set(1.5, 0.55, 1);
    g.add(glowSprite(0xffb45e, 1.1, 0.62)); driftTargets.push({ obj: g, speed: 0.22 + i * 0.02, axis: "x", range: 13, wrap: true, phase: i * 0.7 });
  }
}

export function buildMoon({ root, glowSprite, driftTargets }) {
  const mobile = innerWidth < 700, moonX = mobile ? 1.2 : 3.8, moonY = mobile ? 3.55 : 3.9, moonScale = mobile ? 0.8 : 1.05;
  mesh(new THREE.SphereGeometry(2.1, 48, 32), new THREE.MeshStandardMaterial({ color: 0xf6e4bb, roughness: 1, emissive: 0xf3d59a, emissiveIntensity: 0.68 }), moonX, moonY, -4, root).scale.setScalar(moonScale);
  const bloom = glowSprite(0xffe1a8, mobile ? 8.4 : 11, 0.46); bloom.position.set(moonX, moonY, -4.8); root.add(bloom);
  const light = new THREE.PointLight(0xf0d8a5, mobile ? 14 : 20, 22); light.position.set(moonX, moonY, -2); root.add(light);
  for (let i = 0; i < 4; i++) {
    const cloud = new THREE.Group(); cloud.position.set(-13 + i * 8, 2.1 + (i % 2) * 1.1, -5 - i * 0.9); root.add(cloud);
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0x9eabc1, roughness: 1, transparent: true, opacity: 0.22, depthWrite: false });
    for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(0.75 + (k % 2) * 0.2, 16, 12), cloudMat, (k - 2) * 0.62, (k % 2) * 0.18, 0, cloud).scale.set(1.35, 0.48, 0.42);
    driftTargets.push({ obj: cloud, speed: 0.16 + i * 0.035, axis: "x", range: 16, wrap: true, phase: i * 0.8 });
  }
}

export function buildBoat({ root, t, glowSprite, driftTargets }) {
  const boat = new THREE.Group(), baseX = innerWidth < 700 ? 2.4 : 3.0;
  boat.position.set(baseX, -0.14, -0.3); boat.scale.setScalar(innerWidth < 700 ? 0.56 : 1.18); root.add(boat);
  const hull = mesh(new THREE.CapsuleGeometry(0.55, 5.6, 6, 16), material(0x8e4936, 0.34, 0.12), 0, 0, 0, boat); hull.scale.set(0.7, 1.1, 0.85); hull.rotation.z = Math.PI / 2;
  for (let i = 0; i < 7; i++) {
    const x = -2.4 + i * 0.8; mesh(new THREE.BoxGeometry(0.72, 0.09, 0.62), material(0xb38b60, 0.55), x, 0.27, 0, boat);
    const rower = new THREE.Group(); rower.position.set(x, 0.58, 0.05); boat.add(rower);
    mesh(new THREE.CapsuleGeometry(0.12, 0.36, 3, 8), material(0xd8b58d), 0, 0, 0, rower).rotation.z = -0.18;
    mesh(new THREE.SphereGeometry(0.12, 10, 8), material(0xd6ad85), 0.02, 0.28, 0.02, rower);
    mesh(new THREE.CylinderGeometry(0.025, 0.035, 2.2, 7), material(0xb38e60), 0.55, -0.18, 0.55, rower).rotation.z = 0.8;
    mesh(new THREE.BoxGeometry(0.18, 0.68, 0.08), material(0xcaa574), 1.35, -0.62, 0.55, rower).rotation.z = 0.7;
    driftTargets.push({ obj: rower, speed: 0.55 + i * 0.02, axis: "rotationZ", range: 0.16, phase: i * 0.55 });
  }
  mesh(new THREE.SphereGeometry(0.48, 18, 14), material(t.leaf2, 0.35), -3.55, 0.28, 0, boat).scale.set(1.1, 0.82, 1.2);
  mesh(new THREE.SphereGeometry(0.3, 14, 10), material(0xb46a43, 0.4), -3.92, 0.12, 0, boat).scale.set(1.2, 0.68, 0.88);
  mesh(new THREE.ConeGeometry(0.12, 0.55, 8), material(0xe0bd79), -3.72, 0.68, -0.26, boat).rotation.z = -0.55;
  mesh(new THREE.ConeGeometry(0.12, 0.55, 8), material(0xe0bd79), -3.72, 0.68, 0.26, boat).rotation.z = -0.55;
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe4a8 }); mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat, -3.75, 0.38, -0.39, boat); mesh(new THREE.SphereGeometry(0.055, 8, 8), eyeMat, -3.75, 0.38, 0.39, boat);
  const bowGlow = glowSprite(0xffc27a, 1.5, 0.54); bowGlow.position.set(-3.4, 0.55, 0); boat.add(bowGlow);
  const waveGeo = new THREE.PlaneGeometry(42, 19, 64, 28), position = waveGeo.attributes.position, base = new Float32Array(position.array);
  position.setUsage(THREE.DynamicDrawUsage);
  const water = mesh(waveGeo, new THREE.MeshStandardMaterial({ color: 0x1f4d58, roughness: 0.18, metalness: 0.42, transparent: true, opacity: 0.52, side: THREE.DoubleSide, depthWrite: false }), 0, -0.9, -1, root); water.rotation.x = -Math.PI / 2;
  const wire = mesh(waveGeo, new THREE.MeshBasicMaterial({ color: 0x8fd4cf, wireframe: true, transparent: true, opacity: 0.12, depthWrite: false }), 0, -0.9, -1, root); wire.rotation.x = -Math.PI / 2;
  driftTargets.push({ obj: boat, speed: 0.18, axis: "rotationZ", range: 0.035, phase: 0.2 });
  return { geometry: waveGeo, base, boat, baseX, bounce: 0 };
}

export function buildGears({ root, t, glowSprite, spinTargets, targets }) {
  const mobile = innerWidth < 700, cx = mobile ? 0 : 1.6;
  for (let i = 0; i < 5; i++) {
    const g = new THREE.Group(); g.position.set(cx + (i - 2) * (mobile ? 1.3 : 2.15), 1.35 + (i % 2) * 1.25, -2); root.add(g);
    spinTargets.push({ obj: g, speed: (i % 2 ? -1 : 1) * (0.24 + i * 0.04) });
    mesh(new THREE.TorusGeometry(0.8 + i * 0.08, 0.13, 10, 36), material(i % 2 ? t.leaf : t.leaf2, 0.26, 0.84), 0, 0, 0, g);
    mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.26, 18), material(t.accent, 0.28, 0.78), 0, 0, 0.05, g).rotation.x = Math.PI / 2;
    for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(0.16, 1.3, 0.12), material(t.accent, 0.34, 0.7), 0, 0, 0.02, g).rotation.z = k * Math.PI / 2;
    for (let k = 0; k < 12; k++) mesh(new THREE.BoxGeometry(0.3, 0.32, 0.22), material(t.accent, 0.32, 0.68), Math.cos(k * Math.PI / 6) * (0.93 + i * 0.08), Math.sin(k * Math.PI / 6) * (0.93 + i * 0.08), 0, g).rotation.z = k * Math.PI / 6;
    targets.push({ obj: g, phase: i * 0.5, amp: 0.45 });
  }
  const glow = glowSprite(t.leaf2, 8.2, 0.16); glow.position.set(cx, 1.8, -3); root.add(glow);
  return { boost: 0 };
}

export function buildFlag({ root, t, glowSprite }) {
  const mobile = innerWidth < 700, fg = new THREE.Group(); fg.position.set(mobile ? 0.6 : 1.6, 0, -1.2); root.add(fg);
  mesh(new THREE.CylinderGeometry(0.045, 0.06, 7, 8), material(0xb5a18a), -2, 2, 0, fg);
  const flagGeo = new THREE.PlaneGeometry(3.8, 2.3, 32, 18), position = flagGeo.attributes.position, base = new Float32Array(position.array);
  position.setUsage(THREE.DynamicDrawUsage);
  mesh(flagGeo, new THREE.MeshStandardMaterial({ color: t.leaf, side: THREE.DoubleSide, roughness: 0.72, metalness: 0.06, emissive: 0x3a0d0b, emissiveIntensity: 0.28 }), 0, 4.2, 0, fg);
  const starMat = new THREE.MeshStandardMaterial({ color: 0xffd34f, emissive: 0xc17a16, emissiveIntensity: 1.05, roughness: 0.38, metalness: 0.1, side: THREE.DoubleSide });
  const makeStar = outer => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? outer * 0.43 : outer; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0) s.moveTo(x, y); else s.lineTo(x, y); }
    s.closePath(); return new THREE.ShapeGeometry(s);
  };
  const stars = [[-1.0, 0.42, 0.24], [-0.46, 0.7, 0.13], [-0.2, 0.48, 0.13], [-0.2, 0.16, 0.13], [-0.49, -0.08, 0.13]].map(([x, y, r], i) => {
    const obj = mesh(makeStar(r), starMat, x, 4.2 + y, 0.08, fg);
    if (i > 0) obj.rotation.z = Math.atan2(0.42 - y, -1.0 - x) + Math.PI / 2;
    return { obj, x, y };
  });
  const skyDummy = new THREE.Object3D(), sky = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0x1a141d, roughness: 0.95 }), 36);
  for (let i = 0; i < 36; i++) { const h = rand(0.6, 2.6), w = rand(0.8, 1.5), x = rand(-16, 16); skyDummy.position.set(x, -1.45 + h / 2, rand(-9.5, -7.4)); skyDummy.scale.set(w, h, 1.1); skyDummy.updateMatrix(); sky.setMatrixAt(i, skyDummy.matrix); }
  sky.instanceMatrix.needsUpdate = true; root.add(sky);
  for (let i = 0; i < 10; i++) { const g = glowSprite(0xffc27a, rand(1.1, 2.0), 0.18); g.position.set(rand(-12, 12), rand(-1.2, 0.3), -7); root.add(g); }
  return { geometry: flagGeo, base, stars };
}

export function createEmblem(kind, color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.82, roughness: 0.28, metalness: 0.56 });
  const trim = material(0xf2ede2, 0.32, 0.72);
  let core;
  if (kind === "gear") {
    core = mesh(new THREE.TorusGeometry(0.4, 0.13, 10, 30), mat, 0, 0, 0, g);
    for (let k = 0; k < 8; k++) mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), mat, Math.cos(k * Math.PI / 4) * 0.52, Math.sin(k * Math.PI / 4) * 0.52, 0, g).rotation.z = k * Math.PI / 4;
    mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 16), trim, 0, 0, 0, g).rotation.x = Math.PI / 2;
  } else if (kind === "lantern") {
    core = mesh(new THREE.SphereGeometry(0.4, 18, 14), mat, 0, 0, 0, g); core.scale.set(1, 1.24, 1);
    mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 26), trim, 0, 0.47, 0, g); mesh(new THREE.TorusGeometry(0.3, 0.035, 8, 26), trim, 0, -0.47, 0, g);
  } else if (kind === "station") {
    core = mesh(new THREE.OctahedronGeometry(0.5, 0), mat, 0, 0, 0, g);
    mesh(new THREE.TorusGeometry(0.74, 0.03, 8, 48), trim, 0, 0, 0, g).rotation.x = Math.PI / 2.2;
  } else if (kind === "scroll") {
    core = mesh(new THREE.BoxGeometry(0.6, 0.74, 0.14), mat, 0, 0, 0, g);
    for (const y of [-0.4, 0.4]) mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 12), trim, 0, y, 0, g).rotation.z = Math.PI / 2;
  } else if (kind === "prism") {
    core = mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.8, 5), mat, 0, 0, 0, g);
    mesh(new THREE.ConeGeometry(0.36, 0.34, 5), mat, 0, 0.57, 0, g); mesh(new THREE.ConeGeometry(0.36, 0.34, 5), mat, 0, -0.57, 0, g).rotation.x = Math.PI;
  } else if (kind === "cube") {
    core = mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat, 0, 0, 0, g); core.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), trim, 0, 0, 0, g);
  } else {
    core = mesh(new THREE.ConeGeometry(0.34, 1.05, 4), mat, 0, 0, 0, g);
    mesh(new THREE.ConeGeometry(0.34, 0.72, 4), mat, 0, -0.12, 0, g).rotation.z = Math.PI / 2;
  }
  g.userData.core = core;
  return g;
}
