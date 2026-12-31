import test from "node:test";
import assert from "node:assert/strict";
import {createSparkPool,spawnBurst,stepSparkPool,sparkFade,MAX_SPARK_CAPACITY,MAX_BURST_COUNT} from "../experience/fireworks-core.mjs";

test("spark capacity is bounded and backed by reusable typed arrays",()=>{
 const pool=createSparkPool(9999); assert.equal(pool.capacity,MAX_SPARK_CAPACITY);
 assert.ok(pool.positions instanceof Float32Array); assert.ok(pool.velocities instanceof Float32Array);
});
test("burst count is bounded and particles have finite 3D velocities",()=>{
 const pool=createSparkPool(320); const count=spawnBurst(pool,[1,4,-2],999,()=>.61);
 assert.equal(count,Math.min(320,MAX_BURST_COUNT));
 for(let i=0;i<count;i++){const p=i*3;for(let k=0;k<3;k++)assert.ok(Number.isFinite(pool.positions[p+k])&&Number.isFinite(pool.velocities[p+k]));assert.ok(pool.lifetime[i]>=1.35&&pool.lifetime[i]<=2.65);}
});
test("step advances particles and applies downward gravity",()=>{
 const pool=createSparkPool(8);spawnBurst(pool,[0,0,0],4,()=>.75);
 const y=pool.positions[1],vy=pool.velocities[1];assert.equal(stepSparkPool(pool,.05),4);
 assert.ok(pool.positions[1]>y);assert.ok(pool.velocities[1]<vy);assert.equal(pool.activeCount,4);
});
test("expired particles fade out and release active slots",()=>{
 const pool=createSparkPool(4);spawnBurst(pool,[0,0,0],4,()=>.5);stepSparkPool(pool,.05);assert.ok(sparkFade(pool,0)>0);
 for(let i=0;i<30;i++)stepSparkPool(pool,.1);
 assert.equal(pool.activeCount,0);assert.equal(sparkFade(pool,0),0);
});
test("new bursts reuse the fixed particle buffers",()=>{
 const pool=createSparkPool(12),positions=pool.positions;spawnBurst(pool,[0,1,0],12);spawnBurst(pool,[2,3,4],12);
 assert.equal(pool.capacity,12);assert.equal(pool.positions,positions);assert.equal(pool.cursor,0);
});
