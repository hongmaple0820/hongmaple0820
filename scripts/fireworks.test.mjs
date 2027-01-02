import test from "node:test";
import assert from "node:assert/strict";
import { MAX_SPARK_CAPACITY, MAX_BURST_COUNT, SHELL_TYPES, createSparkPool, spawnBurst, stepSparkPool, sparkFade } from "../experience/fireworks-core.mjs";

const deterministic = (values = [0.25, 0.5, 0.75, 0.1]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

test("spark capacity is bounded and backed by reusable typed arrays", () => {
  const pool = createSparkPool(99999);
  assert.equal(pool.capacity, MAX_SPARK_CAPACITY);
  assert.ok(pool.positions instanceof Float32Array);
  assert.ok(pool.prevPositions instanceof Float32Array);
  assert.ok(pool.velocities instanceof Float32Array);
  assert.equal(pool.activeCount, 0);
});

test("burst count is bounded, supports all six shell types and finite 3D velocities", () => {
  const pool = createSparkPool(640);
  for (const shell of SHELL_TYPES) {
    const spawned = spawnBurst(pool, [1, 2, -3], 9999, deterministic(), { shell, scale: 1.2, tone: 2 });
    assert.equal(spawned, MAX_BURST_COUNT);
    for (let i = 0; i < spawned; i++) {
      assert.ok(Number.isFinite(pool.velocities[i * 3]));
      assert.ok(Number.isFinite(pool.velocities[i * 3 + 1]));
      assert.ok(Number.isFinite(pool.velocities[i * 3 + 2]));
    }
  }
});

test("step advances particles, records previous trail positions and applies gravity", () => {
  const pool = createSparkPool(40);
  spawnBurst(pool, [0, 2, 0], 10, deterministic(), { shell: "chrysanthemum" });
  const vy0 = pool.velocities[1];
  const y0 = pool.positions[1];
  const active = stepSparkPool(pool, 0.05, 2.0);
  assert.equal(active, 10);
  assert.equal(pool.prevPositions[1], y0);
  assert.ok(pool.velocities[1] < vy0, "gravity and drag lower vertical velocity");
});

test("expired particles fade out and release active slots", () => {
  const pool = createSparkPool(20);
  spawnBurst(pool, [0, 0, 0], 6, deterministic());
  for (let i = 0; i < 60; i++) stepSparkPool(pool, 0.08, 2.0);
  assert.equal(pool.activeCount, 0);
  assert.equal(sparkFade(pool, 0), 0);
});

test("new bursts reuse the fixed particle buffers", () => {
  const pool = createSparkPool(12);
  const posRef = pool.positions;
  spawnBurst(pool, [0, 0, 0], 10, deterministic());
  spawnBurst(pool, [2, 3, -1], 10, deterministic());
  assert.equal(pool.positions, posRef);
});
