// High-capacity bounded firework particle engine with trailing velocity vectors,
// air drag, twinkle phase, and 6 distinct cinema shell types.
// Backwards compatible with 3- and 4-argument spawnBurst calls.

export const MAX_SPARK_CAPACITY = 2400;
export const MAX_BURST_COUNT = 320;
export const SHELL_TYPES = ["chrysanthemum", "willow", "peony", "ring", "palm", "crossette"];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const TAU = Math.PI * 2;

export function createSparkPool(capacity = MAX_SPARK_CAPACITY) {
  const size = Math.max(1, Math.min(MAX_SPARK_CAPACITY, Math.floor(Number(capacity) || 1)));
  const age = new Float32Array(size);
  age.fill(Infinity);
  return {
    capacity: size,
    positions: new Float32Array(size * 3),
    prevPositions: new Float32Array(size * 3),
    velocities: new Float32Array(size * 3),
    age,
    lifetime: new Float32Array(size),
    drag: new Float32Array(size),
    twinkle: new Float32Array(size),
    tone: new Uint8Array(size),
    cursor: 0,
    activeCount: 0
  };
}

function shellVelocity(shell, n, count, random) {
  const vertical = random() * 2 - 1;
  const angle = random() * TAU;
  const horiz = Math.sqrt(Math.max(0, 1 - vertical * vertical));
  if (shell === "ring") {
    const theta = (n / Math.max(1, count)) * TAU;
    const band = n % 2 === 0 ? 1 : 0.62;
    const spd = (3.4 + random() * 0.55) * band;
    return { vx: Math.cos(theta) * spd, vy: Math.sin(theta) * spd * 0.42 + 0.35, vz: Math.sin(theta) * spd * 0.9, life: 1.45 + random() * 0.7, drag: 1.15 };
  }
  if (shell === "willow") {
    const spd = 1.65 + random() * 2.1;
    return { vx: Math.cos(angle) * horiz * spd, vy: vertical * spd * 0.75 + 0.95, vz: Math.sin(angle) * horiz * spd, life: 2.2 + random() * 1.1, drag: 1.55 };
  }
  if (shell === "palm") {
    const arms = 9;
    const armAngle = ((n % arms) / arms) * TAU + (random() - 0.5) * 0.16;
    const lift = 0.25 + (n % 3) * 0.28 + (random() - 0.5) * 0.14;
    const spd = 2.6 + random() * 1.85;
    return { vx: Math.cos(armAngle) * spd, vy: lift * spd + 0.7, vz: Math.sin(armAngle) * spd * 0.65, life: 1.9 + random() * 0.8, drag: 1.25 };
  }
  if (shell === "crossette") {
    const spd = 2.4 + random() * 2.8;
    return { vx: Math.cos(angle) * horiz * spd, vy: vertical * spd + 0.55, vz: Math.sin(angle) * horiz * spd, life: 1.35 + random() * 0.8, drag: 0.95 };
  }
  if (shell === "peony") {
    const spd = 1.8 + random() * 2.9;
    return { vx: Math.cos(angle) * horiz * spd, vy: vertical * spd + 0.55, vz: Math.sin(angle) * horiz * spd, life: 1.4 + random() * 0.9, drag: 1.3 };
  }
  // chrysanthemum (classic crisp spherical shell with long glowing tails)
  const shellBias = n % 5 === 0 ? 0.58 : 0.9 + random() * 0.22;
  const spd = 3.25 * shellBias + random() * 1.1;
  return { vx: Math.cos(angle) * horiz * spd, vy: vertical * spd + 0.5, vz: Math.sin(angle) * horiz * spd, life: 1.65 + random() * 0.95, drag: 1.05 };
}

export function spawnBurst(pool, origin, requestedCount = 180, random = Math.random, options = {}) {
  if (!pool || !Array.isArray(origin) || origin.length < 3) {
    throw new TypeError("spawnBurst requires a pool and 3D origin");
  }
  if (typeof random !== "function") throw new TypeError("random must be a function");
  const count = clamp(Math.floor(Number(requestedCount) || 0), 0, Math.min(pool.capacity, MAX_BURST_COUNT));
  const ox = Number(origin[0]) || 0;
  const oy = Number(origin[1]) || 0;
  const oz = Number(origin[2]) || 0;
  const shell = options.shell && SHELL_TYPES.includes(options.shell)
    ? options.shell
    : SHELL_TYPES[Math.floor(random() * SHELL_TYPES.length)];
  const scale = clamp(Number(options.scale) || 1, 0.55, 2.2);
  const fixedTone = Number.isInteger(options.tone) ? ((options.tone % 8) + 8) % 8 : -1;

  for (let n = 0; n < count; n++) {
    const i = pool.cursor;
    pool.cursor = (pool.cursor + 1) % pool.capacity;
    const p = i * 3;
    const v = shellVelocity(shell, n, count, random);
    pool.positions[p] = ox; pool.positions[p + 1] = oy; pool.positions[p + 2] = oz;
    pool.prevPositions[p] = ox; pool.prevPositions[p + 1] = oy; pool.prevPositions[p + 2] = oz;
    pool.velocities[p] = v.vx * scale;
    pool.velocities[p + 1] = v.vy * scale;
    pool.velocities[p + 2] = v.vz * scale;
    pool.age[i] = 0;
    pool.lifetime[i] = v.life * (0.9 + random() * 0.25);
    pool.drag[i] = v.drag;
    pool.twinkle[i] = random() * TAU;
    pool.tone[i] = fixedTone >= 0
      ? (n % 4 === 0 ? (fixedTone + 1) % 8 : fixedTone)
      : (shell === "willow" ? 0 : Math.floor(random() * 8));
  }
  return count;
}

export function stepSparkPool(pool, deltaSeconds, gravity = 2.05) {
  if (!pool) throw new TypeError("stepSparkPool requires a pool");
  const dt = clamp(Number(deltaSeconds) || 0, 0, 0.1);
  const g = Math.max(0, Number(gravity) || 0);
  let active = 0;
  for (let i = 0; i < pool.capacity; i++) {
    if (pool.age[i] >= pool.lifetime[i]) continue;
    const p = i * 3;
    pool.age[i] += dt;
    if (pool.age[i] >= pool.lifetime[i]) { pool.age[i] = Infinity; continue; }
    pool.prevPositions[p] = pool.positions[p];
    pool.prevPositions[p + 1] = pool.positions[p + 1];
    pool.prevPositions[p + 2] = pool.positions[p + 2];
    const damping = Math.exp(-(pool.drag[i] || 1.0) * dt);
    pool.velocities[p] *= damping;
    pool.velocities[p + 1] = pool.velocities[p + 1] * damping - g * dt;
    pool.velocities[p + 2] *= damping;
    pool.positions[p] += pool.velocities[p] * dt;
    pool.positions[p + 1] += pool.velocities[p + 1] * dt;
    pool.positions[p + 2] += pool.velocities[p + 2] * dt;
    active++;
  }
  pool.activeCount = active;
  return active;
}

export function sparkFade(pool, index, time = 0) {
  if (!pool || index < 0 || index >= pool.capacity || !Number.isFinite(pool.age[index])) return 0;
  const life = pool.lifetime[index];
  if (life <= 0) return 0;
  const progress = clamp(pool.age[index] / life, 0, 1);
  const base = clamp(progress * 11, 0, 1) * clamp((1 - progress) / 0.28, 0, 1);
  if (progress > 0.58) {
    const shimmer = 0.72 + 0.28 * Math.sin(time * 26 + (pool.twinkle[index] || 0));
    return base * shimmer;
  }
  return base;
}
