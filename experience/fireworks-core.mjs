export const MAX_SPARK_CAPACITY = 640;
export const MAX_BURST_COUNT = 220;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createSparkPool(capacity = MAX_SPARK_CAPACITY) {
  const size = Math.max(1, Math.min(MAX_SPARK_CAPACITY, Math.floor(Number(capacity) || 1)));
  const age = new Float32Array(size);
  age.fill(Infinity);
  return { capacity:size, positions:new Float32Array(size*3), velocities:new Float32Array(size*3),
    age, lifetime:new Float32Array(size), tone:new Uint8Array(size), cursor:0, activeCount:0 };
}

export function spawnBurst(pool, origin, requestedCount = 140, random = Math.random) {
  if (!pool || !Array.isArray(origin) || origin.length < 3) throw new TypeError("spawnBurst requires a pool and 3D origin");
  if (typeof random !== "function") throw new TypeError("random must be a function");
  const count = clamp(Math.floor(Number(requestedCount)||0), 0, Math.min(pool.capacity, MAX_BURST_COUNT));
  for (let n=0;n<count;n++) {
    const i=pool.cursor; pool.cursor=(pool.cursor+1)%pool.capacity; const p=i*3;
    const vertical=random()*2-1, angle=random()*Math.PI*2;
    const horizontal=Math.sqrt(Math.max(0,1-vertical*vertical)), speed=1.35+random()*2.8;
    pool.positions[p]=Number(origin[0])||0; pool.positions[p+1]=Number(origin[1])||0; pool.positions[p+2]=Number(origin[2])||0;
    pool.velocities[p]=Math.cos(angle)*horizontal*speed;
    pool.velocities[p+1]=vertical*speed+.45;
    pool.velocities[p+2]=Math.sin(angle)*horizontal*speed;
    pool.age[i]=0; pool.lifetime[i]=1.35+random()*1.3; pool.tone[i]=Math.floor(random()*5);
  }
  return count;
}

export function stepSparkPool(pool, deltaSeconds, gravity=2.2) {
  if (!pool) throw new TypeError("stepSparkPool requires a pool");
  const dt=clamp(Number(deltaSeconds)||0,0,.1), g=Math.max(0,Number(gravity)||0);
  let active=0;
  for(let i=0;i<pool.capacity;i++) {
    if(pool.age[i]>=pool.lifetime[i]) continue;
    const p=i*3; pool.age[i]+=dt;
    if(pool.age[i]>=pool.lifetime[i]) { pool.age[i]=Infinity; continue; }
    pool.velocities[p+1]-=g*dt;
    pool.positions[p]+=pool.velocities[p]*dt;
    pool.positions[p+1]+=pool.velocities[p+1]*dt;
    pool.positions[p+2]+=pool.velocities[p+2]*dt;
    active++;
  }
  pool.activeCount=active;
  return active;
}

export function sparkFade(pool,index) {
  if(!pool||index<0||index>=pool.capacity||!Number.isFinite(pool.age[index])) return 0;
  const life=pool.lifetime[index]; if(life<=0)return 0;
  const progress=clamp(pool.age[index]/life,0,1);
  return clamp(progress*9,0,1)*clamp((1-progress)/.22,0,1);
}
