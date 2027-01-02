// 14-Star Dual-Ring Tilted Armillary Works Constellation ("作品星图")
// Losslessly extracted from HongMaple v7 for v8 Works dual-view (Editorial Cards <-> 3D Star Map).
// Inner ring: 7 open-source flagships (WORKS). Outer ring: 7 live online apps (ONLINE_WORKS).

import * as THREE from "three";
import { WORKS, ONLINE_WORKS } from "../data/works-data.mjs";

const TAU = Math.PI * 2;
const tmpV = new THREE.Vector3();

function material(color, roughness = 0.8, metalness = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function addMesh(geo, mat, x, y, z, group) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  group.add(o);
  return o;
}

export function createGlowTexture() {
  const size = 64;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.28, "rgba(255,255,255,0.68)");
  g.addColorStop(0.62, "rgba(255,255,255,0.16)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createEmblem(kind, color) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.82,
    roughness: 0.28,
    metalness: 0.56
  });
  const trim = material(0xf2ede2, 0.32, 0.72);
  let core;
  if (kind === "gear") {
    core = addMesh(new THREE.TorusGeometry(0.4, 0.13, 10, 30), mat, 0, 0, 0, g);
    for (let k = 0; k < 8; k++) {
      addMesh(
        new THREE.BoxGeometry(0.16, 0.2, 0.16),
        mat,
        Math.cos(k * Math.PI / 4) * 0.52,
        Math.sin(k * Math.PI / 4) * 0.52,
        0,
        g
      ).rotation.z = k * Math.PI / 4;
    }
    addMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 16), trim, 0, 0, 0, g).rotation.x = Math.PI / 2;
  } else if (kind === "lantern") {
    core = addMesh(new THREE.SphereGeometry(0.4, 18, 14), mat, 0, 0, 0, g);
    core.scale.set(1, 1.24, 1);
    addMesh(new THREE.TorusGeometry(0.3, 0.035, 8, 26), trim, 0, 0.47, 0, g);
    addMesh(new THREE.TorusGeometry(0.3, 0.035, 8, 26), trim, 0, -0.47, 0, g);
  } else if (kind === "station") {
    core = addMesh(new THREE.OctahedronGeometry(0.5, 0), mat, 0, 0, 0, g);
    addMesh(new THREE.TorusGeometry(0.74, 0.03, 8, 48), trim, 0, 0, 0, g).rotation.x = Math.PI / 2.2;
  } else if (kind === "scroll") {
    core = addMesh(new THREE.BoxGeometry(0.6, 0.74, 0.14), mat, 0, 0, 0, g);
    for (const y of [-0.4, 0.4]) {
      addMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.7, 12), trim, 0, y, 0, g).rotation.z = Math.PI / 2;
    }
  } else if (kind === "prism") {
    core = addMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.8, 5), mat, 0, 0, 0, g);
    addMesh(new THREE.ConeGeometry(0.36, 0.34, 5), mat, 0, 0.57, 0, g);
    addMesh(new THREE.ConeGeometry(0.36, 0.34, 5), mat, 0, -0.57, 0, g).rotation.x = Math.PI;
  } else if (kind === "cube") {
    core = addMesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat, 0, 0, 0, g);
    core.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    addMesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), trim, 0, 0, 0, g);
  } else {
    core = addMesh(new THREE.ConeGeometry(0.34, 1.05, 4), mat, 0, 0, 0, g);
    addMesh(new THREE.ConeGeometry(0.34, 0.72, 4), mat, 0, -0.12, 0, g).rotation.z = Math.PI / 2;
  }
  g.userData.core = core;
  return g;
}

export function addStarMapWorld({ root, mobile = false, glowSprite }) {
  const leaf = 0xa4ccff;
  const leaf2 = 0xe88b68;
  const accent = 0xe6f1ff;

  const pivot = new THREE.Group();
  pivot.position.set(0, 0.05, 0);
  root.add(pivot);

  const core = addMesh(
    new THREE.IcosahedronGeometry(mobile ? 0.42 : 0.54, 1),
    new THREE.MeshStandardMaterial({
      color: 0xfff8eb,
      emissive: leaf2,
      emissiveIntensity: 1.65,
      roughness: 0.16,
      metalness: 0.5
    }),
    0, 0, 0,
    pivot
  );
  const coreCage = addMesh(
    new THREE.TorusGeometry(mobile ? 0.72 : 0.92, 0.018, 8, 64),
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }),
    0, 0, 0,
    pivot
  );
  coreCage.rotation.x = Math.PI / 3;
  pivot.add(glowSprite(leaf2, mobile ? 4.0 : 5.4, 0.72));
  pivot.add(glowSprite(leaf, mobile ? 8.6 : 12.8, 0.2));

  // Two counter-tilted 3D orbital planes so the 14 stars occupy real 3D space
  const innerGroup = new THREE.Group();
  innerGroup.rotation.set(0.46, 0, -0.24);
  pivot.add(innerGroup);
  const outerGroup = new THREE.Group();
  outerGroup.rotation.set(-0.42, 0.34, 0.28);
  pivot.add(outerGroup);

  const innerR = mobile ? 2.35 : 3.35;
  const outerR = mobile ? 3.5 : 4.95;

  const r1 = addMesh(
    new THREE.TorusGeometry(innerR, 0.022, 8, 128),
    new THREE.MeshBasicMaterial({ color: leaf, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }),
    0, 0, 0,
    innerGroup
  );
  r1.rotation.x = Math.PI / 2;

  const r2 = addMesh(
    new THREE.TorusGeometry(outerR, 0.018, 8, 144),
    new THREE.MeshBasicMaterial({ color: leaf2, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }),
    0, 0, 0,
    outerGroup
  );
  r2.rotation.x = Math.PI / 2;

  const r3 = addMesh(
    new THREE.TorusGeometry(innerR * 0.72, 0.012, 8, 96),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }),
    0, 0, 0,
    pivot
  );
  r3.rotation.y = Math.PI / 4;

  const nodes = [];
  const pickables = [];

  const placeRing = (items, holder, radius, yWave, isOuter) => {
    items.forEach((w, i) => {
      const a = (i / items.length) * TAU + (isOuter ? 0.38 : 0.22);
      const base = new THREE.Vector3(Math.cos(a) * radius, Math.sin(a * 2) * yWave, Math.sin(a) * radius);
      const node = new THREE.Group();
      node.position.copy(base);
      holder.add(node);

      const glow = glowSprite(w.accent, isOuter ? (mobile ? 1.15 : 1.55) : (mobile ? 1.55 : 2.15), isOuter ? 0.56 : 0.72);
      node.add(glow);

      const emblem = createEmblem(w.emblem, w.accent);
      emblem.scale.setScalar(isOuter ? (mobile ? 0.54 : 0.68) : (mobile ? 0.7 : 0.92));
      node.add(emblem);

      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(isOuter ? 0.92 : 1.2, 10, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hit.userData.workId = w.id;
      node.add(hit);

      const ring = addMesh(
        new THREE.TorusGeometry(isOuter ? 0.58 : 0.84, 0.02, 8, 56),
        new THREE.MeshBasicMaterial({ color: w.accent, transparent: true, opacity: 0.74, blending: THREE.AdditiveBlending, depthWrite: false }),
        0, 0, 0,
        node
      );
      ring.rotation.x = Math.PI / 2 + (i % 2 ? 0.32 : -0.32);

      holder.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), base.clone()]),
          new THREE.LineBasicMaterial({ color: w.accent, transparent: true, opacity: isOuter ? 0.22 : 0.36, blending: THREE.AdditiveBlending, depthWrite: false })
        )
      );

      nodes.push({
        id: w.id,
        work: w,
        group: node,
        holder,
        core: emblem.userData.core,
        hit,
        glow,
        ring,
        base,
        phase: i * 0.9 + (isOuter ? 1.5 : 0),
        hover: 0,
        angle: a,
        isOuter
      });
      pickables.push(hit);
    });
  };

  placeRing(WORKS, innerGroup, innerR, mobile ? 0.55 : 0.82, false);
  placeRing(ONLINE_WORKS, outerGroup, outerR, mobile ? 0.78 : 1.15, true);

  return {
    pivot,
    core,
    innerGroup,
    outerGroup,
    nodes,
    pickables,
    rotY: 0,
    rotX: 0.18,
    tRotY: 0,
    tRotX: 0.18,
    vRotY: 0,
    vRotX: 0,
    dist: mobile ? 14.2 : 13.8,
    tDist: mobile ? 14.2 : 13.8,
    minDist: 7.5,
    maxDist: 22.0,
    autoSpin: true
  };
}

export function focusWorkInStarMap(sm, workId) {
  if (!sm?.pivot) return false;
  const node = sm.nodes.find(n => n.id === workId);
  if (!node) return false;
  node.group.getWorldPosition(tmpV);
  sm.pivot.worldToLocal(tmpV);
  const targetY = Math.atan2(-tmpV.x, tmpV.z);
  let dy = targetY - sm.rotY;
  while (dy > Math.PI) dy -= TAU;
  while (dy < -Math.PI) dy += TAU;
  sm.tRotY = sm.rotY + dy;
  sm.vRotY = 0;
  return true;
}

export function updateStarMapWorld(sm, dt, time, hoveredWork, dragging) {
  if (!sm) return;
  if (!dragging) {
    if (Math.abs(sm.vRotY) > 0.00015 || Math.abs(sm.vRotX) > 0.00015) {
      sm.tRotY += sm.vRotY;
      sm.tRotX = THREE.MathUtils.clamp(sm.tRotX + sm.vRotX, -1.1, 1.1);
      const decay = Math.exp(-dt * 4.5);
      sm.vRotY *= decay;
      sm.vRotX *= decay;
    } else if (sm.autoSpin) {
      sm.tRotY += dt * 0.1;
    }
  }
  sm.rotY += (sm.tRotY - sm.rotY) * Math.min(1, dt * 8.5);
  sm.rotX += (sm.tRotX - sm.rotX) * Math.min(1, dt * 8.5);
  sm.dist += (sm.tDist - sm.dist) * Math.min(1, dt * 8.5);
  sm.pivot.rotation.y = sm.rotY;
  sm.pivot.rotation.x = sm.rotX;

  if (sm.core) {
    sm.core.rotation.y += dt * 0.42;
    sm.core.rotation.x += dt * 0.24;
  }

  for (const n of sm.nodes) {
    const active = hoveredWork === n.id ? 1 : 0;
    n.hover += (active - n.hover) * Math.min(1, dt * 10);
    const bob = Math.sin(time * 1.45 + n.phase) * (n.isOuter ? 0.12 : 0.09);
    n.group.position.set(n.base.x, n.base.y + bob, n.base.z);
    const scale = 1 + n.hover * 0.28;
    n.group.scale.setScalar(scale);
    if (n.core) {
      n.core.rotation.y += dt * (0.55 + n.hover * 1.8);
      n.core.rotation.x += dt * (0.28 + n.hover * 0.9);
    }
    n.ring.rotation.z += dt * (0.5 + n.hover * 2.1);
    n.glow.material.opacity = (n.isOuter ? 0.52 : 0.68) + n.hover * 0.28;
  }
}

export function disposeStarMapWorld(sm) {
  if (!sm?.pivot) return;
  sm.pivot.traverse(child => {
    child.geometry?.dispose?.();
    if (Array.isArray(child.material)) child.material.forEach(m => m?.dispose?.());
    else child.material?.dispose?.();
  });
}
