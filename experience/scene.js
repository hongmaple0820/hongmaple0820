import * as THREE from "three";
import { createSparkPool, spawnBurst, stepSparkPool, sparkFade } from "./fireworks-core.mjs";

const THEMES = {
  maple:{label:"MAPLE",eyebrow:"HONGMAPLE · SIGNATURE WORLD",title:["A world in","quiet motion."],description:"A living maple landscape. Light moves through the canopy; leaves drift through a quiet, open space.",bg:0x101923,fog:0x182a31,ground:0x17231f,leaf:0xc85e43,leaf2:0xe59a63,accent:0xe9b68a,kind:"maple"},
  newyear:{label:"NEW YEAR",eyebrow:"NEW YEAR · A NEW CHAPTER",title:["The next","chapter begins."],description:"A midnight horizon, layered fireworks and a live countdown to the year ahead.",bg:0x101a2c,fog:0x263d59,ground:0x101c29,leaf:0xf5b85c,leaf2:0xf4d48b,accent:0xffe8bd,kind:"fireworks",countdown:"year"},
  christmas:{label:"CHRISTMAS",eyebrow:"WINTER LIGHTS · DECEMBER",title:["A little","winter magic."],description:"A sculptural evergreen, warm lights and slow snow drifting through the winter air.",bg:0x101d27,fog:0x233a43,ground:0x172a31,leaf:0x467a65,leaf2:0xc85e43,accent:0xf5d59b,kind:"christmas"},
  spring:{label:"SPRING FESTIVAL",eyebrow:"LUNAR NEW YEAR · SPRING",title:["A season","of reunion."],description:"Lanterns rise above a distant city as light and celebration fill the night.",bg:0x29171c,fog:0x54252a,ground:0x281b20,leaf:0xd84d3e,leaf2:0xf0b75d,accent:0xffd58a,kind:"spring",countdown:"spring"},
  lantern:{label:"LANTERN",eyebrow:"LANTERN FESTIVAL · GLOW",title:["Light finds","its way home."],description:"A river of reflections, suspended lanterns and soft golden light.",bg:0x171d31,fog:0x303750,ground:0x151d2b,leaf:0xe3a44e,leaf2:0xd95c45,accent:0xffd88e,kind:"lantern"},
  mayday:{label:"MAY DAY",eyebrow:"MAY DAY · MAKE SOMETHING",title:["Built by","many hands."],description:"A kinetic study of craft, structure and the quiet beauty of things made well.",bg:0x18232a,fog:0x31433e,ground:0x1b2a29,leaf:0xd77b4e,leaf2:0xe2b66e,accent:0xb9c7b2,kind:"gears"},
  dragonboat:{label:"DRAGON BOAT",eyebrow:"DRAGON BOAT · RIVER LIGHT",title:["Move with","the current."],description:"A dragon boat glides across layered water, leaving ripples in the evening light.",bg:0x10232b,fog:0x234b52,ground:0x102b32,leaf:0xd66c4d,leaf2:0xe9b36b,accent:0x9dd3ca,kind:"boat"},
  midautumn:{label:"MID-AUTUMN",eyebrow:"MID-AUTUMN · UNDER ONE MOON",title:["Under the","same moon."],description:"A luminous moon above distant hills, with clouds moving across a quiet night.",bg:0x151c31,fog:0x303c58,ground:0x172033,leaf:0xe7bd78,leaf2:0xb4c4d8,accent:0xffe6b0,kind:"moon"},
  national:{label:"NATIONAL DAY",eyebrow:"NATIONAL DAY · HORIZON",title:["A wider","horizon."],description:"A city of light, a rising flag and a long view toward the future.",bg:0x211a25,fog:0x53323a,ground:0x241c27,leaf:0xc94c3f,leaf2:0xe6aa62,accent:0xf2d39c,kind:"flag"}
};
const ORDER=["maple","newyear","christmas","spring","lantern","mayday","dragonboat","midautumn","national"];
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lunarFmt=new Intl.DateTimeFormat("en-u-ca-chinese",{month:"numeric",day:"numeric",timeZone:"Asia/Shanghai"});
function lunarParts(date){const p=Object.fromEntries(lunarFmt.formatToParts(date).map(x=>[x.type,x.value]));return {month:Number(String(p.month||"").replace(/^M/,"")),day:Number(p.day)}}
function dateAt(y,m,d){return new Date(Date.UTC(y,m-1,d,4))}
function daysBetween(a,b){return Math.max(0,Math.ceil((Date.UTC(b.getUTCFullYear(),b.getUTCMonth(),b.getUTCDate())-Date.UTC(a.getUTCFullYear(),a.getUTCMonth(),a.getUTCDate()))/86400000))}
function selectTheme(now=new Date()){
 const dt=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Shanghai",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);
 const [y,m,d]=dt.split("-").map(Number);
 const lunar=lunarParts(now);
 if((m===12&&d>=28)||(m===1&&d<=2))return "newyear";
 if(m===12&&d>=20&&d<=26)return "christmas";
 if(lunar.month===1&&lunar.day<=3)return "spring";
 if(lunar.month===1&&lunar.day>=14&&lunar.day<=16)return "lantern";
 if(m===5&&d<=5)return "mayday";
 if(lunar.month===5&&lunar.day>=4&&lunar.day<=6)return "dragonboat";
 if(lunar.month===8&&lunar.day>=14&&lunar.day<=16)return "midautumn";
 if(m===10&&d<=7)return "national";
 return "maple";
}
function nextCountdown(kind,now=new Date()){
 const current=now.getUTCFullYear();
 if(kind==="year"){const t=dateAt(current+1,1,1);return {label:"DAYS TO THE NEW YEAR",days:daysBetween(now,t)}}
 const targetDay=1;
 for(let i=0;i<400;i++){const d=new Date(now.getTime()+i*86400000);const l=lunarParts(d);if(l.month===1&&l.day===targetDay&&i>0)return {label:"DAYS TO LUNAR NEW YEAR",days:i}}
 return null;
}
let scene,renderer,camera,root,clock,raf=0,paused=false,active="maple",auto=true,particles,particleVel,fireworksSystem=null,fireworksTexture=null,waterSystem=null,flagSystem=null,driftTargets=[],spinTargets=[],fallingLeaves=[],targets=[],pointer=new THREE.Vector2(),mouseTarget=new THREE.Vector2(),lastFrame=0;
const material=(color,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
function mesh(geo,mat,x,y,z,group=root){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);group.add(o);return o}
function addLights(t){scene.background=new THREE.Color(t.bg);scene.fog=new THREE.FogExp2(t.fog,.018);root.add(new THREE.HemisphereLight(0xc7d9e7,0x17151b,1.5));const key=new THREE.DirectionalLight(t.accent,3.2);key.position.set(-5,9,7);root.add(key);const rim=new THREE.PointLight(t.leaf,24,22);rim.position.set(5,3,-2);root.add(rim)}
function makeGround(t){mesh(new THREE.PlaneGeometry(80,80),material(t.ground,1),0,-1.45,0).rotation.x=-Math.PI/2;for(let i=0;i<8;i++){const ridge=mesh(new THREE.SphereGeometry(1,24,12),material(i%2?t.fog:t.ground),-13+i*4.3,-1.1,-10-i*.8);ridge.scale.set(5,.7,2.8)}}
function makeParticles(t,kind){const count=kind==="fireworks"?48:kind==="snow"?180:kind==="water"?100:130;const pos=new Float32Array(count*3);particleVel=new Float32Array(count*3);for(let i=0;i<count;i++){pos[i*3]=(Math.random()-.5)*26;pos[i*3+1]=Math.random()*12-2;pos[i*3+2]=(Math.random()-.5)*16-3;particleVel[i*3]=(Math.random()-.5)*.25;particleVel[i*3+1]=kind==="snow"?-(.3+Math.random()*.7):.08+Math.random()*.28;particleVel[i*3+2]=(Math.random()-.5)*.2}const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pos,3));const m=new THREE.PointsMaterial({color:t.accent,size:kind==="fireworks"?.075:.055,transparent:true,opacity:.82,depthWrite:false});particles=new THREE.Points(g,m);root.add(particles)}
function addFireworksTown(t){
 const dark=material(0x101923,1);
 const lit=new THREE.MeshStandardMaterial({color:0xffcf83,emissive:0xd88b42,emissiveIntensity:1.6,roughness:.45});
 for(let i=0;i<17;i++){
  const x=-15+i*1.85+(Math.random()-.5)*.35,h=.65+Math.random()*2.2,w=.95+Math.random()*.55,z=-8.5-Math.random()*2;
  mesh(new THREE.BoxGeometry(w,h,1.1),dark,x,-1.45+h/2,z);
  const rows=Math.max(1,Math.floor(h/.48));
  for(let row=0;row<rows;row++)for(let col=0;col<2;col++){
   if(Math.random()<.2)continue;
   mesh(new THREE.PlaneGeometry(.12,.16),lit,x+(col-.5)*w*.42,-1.45+.3+row*.42,z+.59);
  }
 }
}
function createSparkTexture(){
 const size=32,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(x+.5-size/2)/(size/2),dy=(y+.5-size/2)/(size/2),distance=Math.sqrt(dx*dx+dy*dy);
  const p=(y*size+x)*4,alpha=distance>=1?0:Math.round(255*Math.pow(1-distance,2.1));
  data[p]=255;data[p+1]=255;data[p+2]=255;data[p+3]=alpha;
 }
 const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
 texture.needsUpdate=true;texture.generateMipmaps=false;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;
 return texture;
}
function initFireworks(){
 const capacity=640,pool=createSparkPool(capacity);fireworksTexture=createSparkTexture();
 const sparkGeometry=new THREE.BufferGeometry(),sparkPositions=new Float32Array(capacity*3),sparkColors=new Float32Array(capacity*3);
 sparkGeometry.setAttribute("position",new THREE.BufferAttribute(sparkPositions,3));
 sparkGeometry.setAttribute("color",new THREE.BufferAttribute(sparkColors,3));
 const sparkPoints=new THREE.Points(sparkGeometry,new THREE.PointsMaterial({color:0xffffff,size:.36,map:fireworksTexture,vertexColors:true,transparent:true,opacity:1,alphaTest:.003,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true,toneMapped:false}));sparkPoints.frustumCulled=false;root.add(sparkPoints);
 const rocketCount=5,trailSteps=9,rocketPositions=new Float32Array(rocketCount*3);
 const rocketGeometry=new THREE.BufferGeometry();rocketGeometry.setAttribute("position",new THREE.BufferAttribute(rocketPositions,3));
 const rocketPoints=new THREE.Points(rocketGeometry,new THREE.PointsMaterial({color:0xfff0c4,size:.22,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}));rocketPoints.frustumCulled=false;root.add(rocketPoints);
 const trailPositions=new Float32Array(rocketCount*trailSteps*3),trailColors=new Float32Array(rocketCount*trailSteps*3);
 const trailGeometry=new THREE.BufferGeometry();trailGeometry.setAttribute("position",new THREE.BufferAttribute(trailPositions,3));trailGeometry.setAttribute("color",new THREE.BufferAttribute(trailColors,3));
 const trailPoints=new THREE.Points(trailGeometry,new THREE.PointsMaterial({size:.1,vertexColors:true,transparent:true,opacity:.82,depthWrite:false,blending:THREE.AdditiveBlending}));trailPoints.frustumCulled=false;root.add(trailPoints);
 document.body.dataset.fireworkBursts="0";fireworksSystem={pool,sparkGeometry,rocketGeometry,trailGeometry,bursts:0,rockets:Array.from({length:rocketCount},()=>({active:false,x:0,y:0,z:0,vx:0,vy:0,vz:0})),trailSteps,palette:[0xffe7a1,0xffb55e,0xff684e,0xffe8df,0x9fd8ff].map(c=>new THREE.Color(c)),spawnIn:.18};
}
function launchFirework(system){
 const r=system.rockets.find(item=>!item.active);if(!r)return;
 r.active=true;r.x=(Math.random()-.5)*11;r.y=-1.15;r.z=-2.2-Math.random()*3.8;
 r.vx=(Math.random()-.5)*.5;r.vy=5.15+Math.random()*1.1;r.vz=(Math.random()-.5)*.22;
}
function updateFireworks(dt){
 const s=fireworksSystem;if(!s)return;
 s.spawnIn-=dt;if(s.spawnIn<=0){launchFirework(s);s.spawnIn=.52+Math.random()*.55;}
 const gravity=2.55,rocketAttr=s.rocketGeometry.attributes.position,trailPos=s.trailGeometry.attributes.position,trailCol=s.trailGeometry.attributes.color;
 const steps=s.trailSteps;
 for(let i=0;i<s.rockets.length;i++){
  const r=s.rockets[i];
  if(r.active){r.x+=r.vx*dt;r.y+=r.vy*dt;r.z+=r.vz*dt;r.vy-=gravity*dt;if(r.vy<=0){spawnBurst(s.pool,[r.x,r.y,r.z],132+Math.floor(Math.random()*48));s.bursts+=1;document.body.dataset.fireworkBursts=String(s.bursts);r.active=false;}}
  if(r.active){
   rocketAttr.setXYZ(i,r.x,r.y,r.z);
   for(let k=0;k<steps;k++){const age=k*.045,fade=1-k/steps,index=i*steps+k;trailPos.setXYZ(index,r.x-r.vx*age,r.y-r.vy*age+.5*gravity*age*age,r.z-r.vz*age);trailCol.setXYZ(index,fade,fade*.72,fade*.35);}
  }else{
   rocketAttr.setXYZ(i,0,-100,0);
   for(let k=0;k<steps;k++){const index=i*steps+k;trailPos.setXYZ(index,0,-100,0);trailCol.setXYZ(index,0,0,0);}
  }
 }
 rocketAttr.needsUpdate=true;trailPos.needsUpdate=true;trailCol.needsUpdate=true;
 stepSparkPool(s.pool,dt,2.05);
 const pos=s.sparkGeometry.attributes.position,col=s.sparkGeometry.attributes.color,pool=s.pool;
 for(let i=0;i<pool.capacity;i++){
  if(pool.age[i]>=pool.lifetime[i]){pos.setXYZ(i,0,-100,0);col.setXYZ(i,0,0,0);continue;}
  const p=i*3,tint=s.palette[pool.tone[i]],fade=sparkFade(pool,i);
  pos.setXYZ(i,pool.positions[p],pool.positions[p+1],pool.positions[p+2]);col.setXYZ(i,tint.r*fade,tint.g*fade,tint.b*fade);
 }
 pos.needsUpdate=true;col.needsUpdate=true;
}
function addMaple(t){
 const mobile=innerWidth<700,canopy=new THREE.Group();
 canopy.position.set(mobile?3.2:6.5,0,-1.2);
 canopy.scale.setScalar(mobile?.48:.82);
 root.add(canopy);
 const trunk=mesh(new THREE.CylinderGeometry(.16,.34,5,12),material(0x594034),0,1,0,canopy);
 trunk.rotation.z=-.12;
 for(let i=0;i<7;i++){
  const y=2.5+i*.42;
  const branch=mesh(new THREE.CylinderGeometry(.035,.1,2.3-i*.12,7),material(0x644534),Math.sin(i*2)*.7,y,0,canopy);
  branch.rotation.z=(i%2?-.9:.9);
 }
 const canopyLeaves=mobile?56:100;
 for(let i=0;i<canopyLeaves;i++){
  const a=Math.random()*Math.PI*2,r=2+Math.random()*4,y=2+Math.random()*4;
  const leaf=mesh(new THREE.SphereGeometry(.16+Math.random()*.13,7,6),material(Math.random()>.45?t.leaf:t.leaf2,.6),Math.cos(a)*r,y,Math.sin(a)*r-1,canopy);
  leaf.scale.set(1.2,.55,.75);leaf.rotation.z=Math.random()*2;
  targets.push({obj:leaf,phase:Math.random()*6,amp:.08+Math.random()*.18});
 }
}

function addFallingMapleLeaves(t){
 const shape=new THREE.Shape();
 shape.moveTo(0,-.48);
 shape.bezierCurveTo(-.05,-.3,-.22,-.25,-.34,-.34);
 shape.bezierCurveTo(-.28,-.18,-.28,-.08,-.49,-.13);
 shape.bezierCurveTo(-.42,.03,-.31,.1,-.37,.29);
 shape.bezierCurveTo(-.18,.25,-.08,.34,0,.49);
 shape.bezierCurveTo(.08,.34,.18,.25,.37,.29);
 shape.bezierCurveTo(.31,.1,.42,.03,.49,-.13);
 shape.bezierCurveTo(.28,-.08,.28,-.18,.34,-.34);
 shape.bezierCurveTo(.22,-.25,.05,-.3,0,-.48);
 shape.closePath();
 const geometry=new THREE.ShapeGeometry(shape,8);
 const mats=[
  new THREE.MeshStandardMaterial({color:t.leaf,roughness:.62,side:THREE.DoubleSide,emissive:0x24100b,emissiveIntensity:.16}),
  new THREE.MeshStandardMaterial({color:t.leaf2,roughness:.62,side:THREE.DoubleSide,emissive:0x28190b,emissiveIntensity:.14})
 ];
 const stemGeometry=new THREE.CylinderGeometry(.009,.012,.22,5);
 const stemMat=new THREE.MeshStandardMaterial({color:0x76513a,roughness:1});
 const mobile=innerWidth<700,count=mobile?7:14;
 const nextX=()=>mobile?3.4+Math.random()*2.2:2.5+Math.random()*9;
 for(let i=0;i<count;i++){
  const group=new THREE.Group();
  const obj=mesh(geometry,mats[i%2],0,0,0,group);
  obj.rotation.z=Math.random()*.5-.25;
  const stem=mesh(stemGeometry,stemMat,0,-.57,.012,group);
  stem.rotation.z=(Math.random()-.5)*.12;
  group.position.set(nextX(),-1+Math.random()*9,-2.2-Math.random()*2.8);
  group.scale.setScalar(mobile?.24+Math.random()*.12:.34+Math.random()*.28);
  group.rotation.set((Math.random()-.5)*.45,(Math.random()-.5)*.5,Math.random()*Math.PI);
  root.add(group);
  fallingLeaves.push({obj:group,speed:.28+Math.random()*.38,drift:.2+Math.random()*.55,phase:Math.random()*Math.PI*2,spin:(Math.random()-.5)*.8,nextX});
 }
}
function addChristmas(t){
 const trunk=mesh(new THREE.CylinderGeometry(.22,.35,2.8,10),material(0x70482f),0,-.1,0);
 for(let i=0;i<5;i++){
  const y=-.2+i*.68,r=2.7-i*.43;
  const cone=mesh(new THREE.ConeGeometry(r,2.2,9),material(i%2?0x285647:0x1d493f),0,y+i*.18,0);
  cone.rotation.y=i*.35;
 }
 // A continuous warm-gold garland follows the tree's silhouette.
 const garlandPoints=[];
 for(let i=0;i<=180;i++){
  const p=i/180,y=-1.05+p*3.55,turn=p*3.15*Math.PI,r=2.35-p*1.62;
  garlandPoints.push(new THREE.Vector3(Math.cos(turn)*r,y,Math.sin(turn)*r));
 }
 const garlandCurve=new THREE.CatmullRomCurve3(garlandPoints);
 const garland=mesh(new THREE.TubeGeometry(garlandCurve,220,.035,7,false),
  new THREE.MeshStandardMaterial({color:0xe3b66f,emissive:0x986022,emissiveIntensity:.7,metalness:.62,roughness:.34}),0,0,0);
 // Instancing keeps dozens of warm lights to one draw call.
 const bulbGeometry=new THREE.SphereGeometry(.075,8,8);
 const bulbMaterial=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:1.8,roughness:.25});
 const bulbs=new THREE.InstancedMesh(bulbGeometry,bulbMaterial,70),dummy=new THREE.Object3D();
 for(let i=0;i<70;i++){
  const y=-.82+Math.random()*3.75,r=(2.35-(y+1.05)*.46)*(.78+Math.random()*.18),a=Math.random()*Math.PI*2;
  dummy.position.set(Math.cos(a)*r,y,Math.sin(a)*r);dummy.scale.setScalar(.72+Math.random()*.5);dummy.updateMatrix();bulbs.setMatrixAt(i,dummy.matrix);
  const palette=[0xffd58a,0xe8a16d,0xf4e2bd,0xc85e43];
  bulbs.setColorAt(i,new THREE.Color(palette[i%palette.length]));
 }
 bulbs.instanceMatrix.needsUpdate=true;if(bulbs.instanceColor)bulbs.instanceColor.needsUpdate=true;root.add(bulbs);
 const gold=material(t.accent,.3,.45),star=mesh(new THREE.OctahedronGeometry(.42),gold,0,2.9,0);
 targets.push({obj:star,phase:0,amp:.12});
 // Wrapped gifts add a grounded foreground layer without obscuring the tree.
 const giftColors=[0x9c3e38,0xd3ad6b,0x315b50];
 for(let i=0;i<3;i++){
  const g=new THREE.Group(),x=-1.15+i*1.12,z=.75+(i%2)*.22,size=.66+(i%2)*.12;
  g.position.set(x,-1.28,z);root.add(g);
  const boxMaterial=material(giftColors[i],.42,.16),ribbonMaterial=material(i===1?0x8e3d36:0xe8d3a8,.35,.28);
  mesh(new THREE.BoxGeometry(size,size*.78,size*.72),boxMaterial,0,size*.39,0,g);
  mesh(new THREE.BoxGeometry(size*.13,size*.8,size*.76),ribbonMaterial,0,size*.39,0,g);
  mesh(new THREE.BoxGeometry(size,size*.8,size*.12),ribbonMaterial,0,size*.39,0,g);
  const bow=mesh(new THREE.TorusGeometry(size*.14,.035,6,14),ribbonMaterial,0,size*.84,0,g);bow.rotation.x=Math.PI/2;
 }
}
function createFestivalLantern(color,accent,scale=1){
 const g=new THREE.Group();g.scale.setScalar(scale);
 const shellMat=new THREE.MeshStandardMaterial({color,roughness:.38,metalness:.08,emissive:color,emissiveIntensity:.32});
 const trimMat=new THREE.MeshStandardMaterial({color:accent,roughness:.32,metalness:.58});
 const profile=[new THREE.Vector2(0,-.43),new THREE.Vector2(.13,-.4),new THREE.Vector2(.27,-.27),new THREE.Vector2(.34,-.08),new THREE.Vector2(.34,.08),new THREE.Vector2(.27,.27),new THREE.Vector2(.13,.4),new THREE.Vector2(0,.43)];
 mesh(new THREE.LatheGeometry(profile,24),shellMat,0,0,0,g);
 mesh(new THREE.TorusGeometry(.27,.035,8,24),trimMat,0,.39,0,g);
 mesh(new THREE.TorusGeometry(.27,.035,8,24),trimMat,0,-.39,0,g);
 mesh(new THREE.CylinderGeometry(.13,.13,.09,12),trimMat,0,.47,0,g);
 mesh(new THREE.CylinderGeometry(.018,.018,.11,7),trimMat,0,.56,0,g);
 for(let rib=0;rib<8;rib++){
  const a=rib*Math.PI/4,x=Math.cos(a)*.335,z=Math.sin(a)*.335;
  const rod=mesh(new THREE.CylinderGeometry(.012,.012,.68,5),trimMat,x,0,z,g);
  rod.rotation.z=Math.sin(a)*.08;rod.rotation.x=-Math.cos(a)*.08;
 }
 mesh(new THREE.CylinderGeometry(.018,.018,.28,6),trimMat,0,-.58,0,g);
 mesh(new THREE.SphereGeometry(.045,8,8),trimMat,0,-.75,0,g);
 return g;
}
function addLanterns(t){
 const mobile=innerWidth<700;
 for(let i=0;i<9;i++){
  const x=(i%3-1)*(mobile?1.8:2.25)+2.5+(Math.random()-.5)*.28;
  const y=1.35+Math.floor(i/3)*1.55,z=-2-Math.floor(i/3)*2;
  const g=createFestivalLantern(i%2?t.leaf:t.leaf2,t.accent,mobile?.76:.92);
  g.position.set(x,y,z);root.add(g);
  targets.push({obj:g,phase:i*.7,amp:.13});
 }
}
function addSpringScene(t){
 addLanterns(t);
 const stone=material(0x6c3530,.75),gold=material(0xe0ad61,.45,.25);
 const mobile=innerWidth<700;
 const gate=new THREE.Group();gate.position.set(mobile?1.7:2.5,-.15,-3.8);gate.scale.setScalar(mobile?.64:.88);root.add(gate);
 mesh(new THREE.BoxGeometry(.34,4.4,.5),stone,-3,1.9,0,gate);
 mesh(new THREE.BoxGeometry(.34,4.4,.5),stone,3,1.9,0,gate);
 mesh(new THREE.BoxGeometry(7.1,.42,.8),stone,0,4.05,0,gate);
 mesh(new THREE.BoxGeometry(6.3,.16,.85),gold,0,3.73,.04,gate);
 const roof=mesh(new THREE.ConeGeometry(4.1,.85,4),stone,0,4.55,0,gate);roof.rotation.y=Math.PI/4;roof.scale.z=.62;
 for(let i=0;i<7;i++){
  const x=-7+i*2.3,h=1.2+Math.random()*1.8;
  mesh(new THREE.BoxGeometry(1.5,h,1.2),material(0x39252c),x,-1.45+h/2,-8.2);
  for(let k=0;k<3;k++)mesh(new THREE.PlaneGeometry(.11,.16),gold,x-.42+k*.42,-1.1+h*.45,-7.58);
 }
 for(let i=0;i<7;i++){
  const x=-6+i*2,y=5.1+(i%2)*.35;
  const lantern=new THREE.Group();lantern.position.set(x,y-.75,-2.4);root.add(lantern);
  const body=mesh(new THREE.SphereGeometry(.3,14,12),new THREE.MeshStandardMaterial({color:i%2?0xf1bd64:0xc9483c,roughness:.38,emissive:i%2?0x6d3f12:0x651712,emissiveIntensity:1.15}),0,0,0,lantern);body.scale.set(.78,1.12,.78);
  mesh(new THREE.CylinderGeometry(.15,.15,.075,10),gold,0,.34,0,lantern);
  mesh(new THREE.CylinderGeometry(.012,.012,.35,5),gold,0,-.48,0,lantern);
  targets.push({obj:lantern,phase:i*.72,amp:.12});
 }
}

function addLanternFestival(t){
 const mobile=innerWidth<700;
 const river=mesh(new THREE.PlaneGeometry(42,12,48,18),new THREE.MeshStandardMaterial({color:0x243e57,roughness:.24,metalness:.42,transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}),0,-1.28,-2);
 river.rotation.x=-Math.PI/2;
 const bridge=mesh(new THREE.TorusGeometry(5.1,.2,10,64,Math.PI),material(0x8a684f,.42,.35),mobile?2:2.2,-.72,-2.2);bridge.rotation.z=Math.PI;bridge.scale.setScalar(mobile?.62:.82);
 for(let i=0;i<9;i++){
  const x=(mobile?1.05:-3.2)+i*(mobile?.78:1.42),y=1.05+(i%3)*.82,z=-4.5-(i%3)*.65;
  const group=new THREE.Group();group.position.set(x,y,z);group.scale.setScalar(mobile?.86:1);root.add(group);
  const lantern=createFestivalLantern(i%2?0xf5c77b:0xe47b55,0xd8b47a,.82);
  group.add(lantern);
  targets.push({obj:group,phase:i*.55,amp:.2});
  const reflection=mesh(new THREE.PlaneGeometry(.34,1.3),new THREE.MeshBasicMaterial({color:i%2?0xeab86c:0xd76c4a,transparent:true,opacity:.2,side:THREE.DoubleSide,depthWrite:false}),x,-1.18,z+.25);reflection.rotation.x=-Math.PI/2;reflection.rotation.z=(Math.random()-.5)*.12;
 }
 for(let i=0;i<5;i++){
  const group=new THREE.Group();group.position.set(mobile?1.2+i*.9:-4.5+i*3.7,4.7+(i%2)*.35,-5.5);group.scale.setScalar(mobile?.78:1);root.add(group);
  group.add(createFestivalLantern(0xd74f42,0xe7bd7b,.68));
  targets.push({obj:group,phase:i*.9,amp:.1});
 }
}
function addMoon(t){
 const mobile=innerWidth<700,moonX=mobile?1.35:4,moonY=mobile?3.75:4,moonScale=mobile?.78:1;
 const moon=mesh(new THREE.SphereGeometry(2.1,48,32),new THREE.MeshStandardMaterial({color:0xf2dcb0,roughness:.95,emissive:0x6d5736,emissiveIntensity:.45}),moonX,moonY,-4);moon.scale.setScalar(moonScale);
 const halo=mesh(new THREE.SphereGeometry(2.8,32,24),new THREE.MeshBasicMaterial({color:t.accent,transparent:true,opacity:.09,side:THREE.BackSide}),moonX,moonY,-4);halo.scale.setScalar(moonScale);
 const moonLight=new THREE.PointLight(0xf0d8a5,mobile?14:18,20);moonLight.position.set(moonX,moonY,-2);root.add(moonLight);
 for(let i=0;i<22;i++)mesh(new THREE.SphereGeometry(.025+Math.random()*.04,6,6),material(0xf3dfb8),Math.random()*22-11,Math.random()*9-1,-8-Math.random()*8);
 for(let i=0;i<4;i++){
  const cloud=new THREE.Group();cloud.position.set(-13+i*8,2.1+(i%2)*1.1,-5-i*.9);root.add(cloud);
  const cloudMat=new THREE.MeshStandardMaterial({color:0x9eabc1,roughness:1,transparent:true,opacity:.2,depthWrite:false});
  for(let k=0;k<5;k++){const puff=mesh(new THREE.SphereGeometry(.75+(k%2)*.2,16,12),cloudMat,(k-2)*.62,(k%2)*.18,0,cloud);puff.scale.set(1.35,.48,.42);}
  driftTargets.push({obj:cloud,speed:.16+i*.035,axis:"x",range:16,wrap:true,phase:i*.8});
 }
}
function addBoat(t){
 const boat=new THREE.Group(),baseX=innerWidth<700?2.65:3.05;boat.position.set(baseX,-.14,-.3);boat.scale.setScalar(innerWidth<700?.55:1.16);root.add(boat);
 const hull=mesh(new THREE.CapsuleGeometry(.55,5.6,6,16),material(0x8e4936,.34,.12),0,0,0,boat);hull.scale.set(.7,1.1,.85);hull.rotation.z=Math.PI/2;
 const keel=mesh(new THREE.CapsuleGeometry(.15,4.8,4,10),material(0x57362d,.55),0,-.22,.05,boat);keel.rotation.z=Math.PI/2;keel.scale.set(.55,.4,.85);
 for(let i=0;i<7;i++){
  const x=-2.4+i*.8;
  mesh(new THREE.BoxGeometry(.72,.09,.62),material(0xb38b60,.55),x,.27,0,boat);
  const rower=new THREE.Group();rower.position.set(x,.58,.05);boat.add(rower);
  const torso=mesh(new THREE.CapsuleGeometry(.12,.36,3,8),material(0xd8b58d),0,0,0,rower);torso.rotation.z=-.18;
  mesh(new THREE.SphereGeometry(.12,10,8),material(0xd6ad85),.02,.28,.02,rower);
  const oar=mesh(new THREE.CylinderGeometry(.025,.035,2.2,7),material(0xb38e60),.55,-.18,.55,rower);oar.rotation.z=.8;
  const blade=mesh(new THREE.BoxGeometry(.18,.68,.08),material(0xcaa574),1.35,-.62,.55,rower);blade.rotation.z=.7;
  driftTargets.push({obj:rower,speed:.55+i*.02,axis:"rotationZ",range:.16,phase:i*.55});
 }
 const head=mesh(new THREE.SphereGeometry(.48,18,14),material(t.leaf2,.35),-3.55,.28,0,boat);head.scale.set(1.1,.82,1.2);const muzzle=mesh(new THREE.SphereGeometry(.3,14,10),material(0xb46a43,.4),-3.92,.12,0,boat);muzzle.scale.set(1.2,.68,.88);
 const horn1=mesh(new THREE.ConeGeometry(.12,.55,8),material(0xe0bd79),-3.72,.68,-.26,boat);horn1.rotation.z=-.55;
 const horn2=mesh(new THREE.ConeGeometry(.12,.55,8),material(0xe0bd79),-3.72,.68,.26,boat);horn2.rotation.z=-.55;
 const eyeMat=new THREE.MeshBasicMaterial({color:0xffe4a8});mesh(new THREE.SphereGeometry(.055,8,8),eyeMat,-3.75,.38,-.39,boat);mesh(new THREE.SphereGeometry(.055,8,8),eyeMat,-3.75,.38,.39,boat);
 const waveGeo=new THREE.PlaneGeometry(42,19,64,28),position=waveGeo.attributes.position,base=new Float32Array(position.array);
 position.setUsage(THREE.DynamicDrawUsage);
 mesh(waveGeo,new THREE.MeshStandardMaterial({color:0x28515a,roughness:.2,metalness:.38,wireframe:true,transparent:true,opacity:.22}),0,-.9,-1).rotation.x=-Math.PI/2;
 mesh(new THREE.PlaneGeometry(15,1.8),new THREE.MeshBasicMaterial({color:0x7dbfc0,transparent:true,opacity:.1,side:THREE.DoubleSide}),0,-.86,-1.1).rotation.x=-Math.PI/2;
 waterSystem={geometry:waveGeo,base,boat,baseX};
 driftTargets.push({obj:boat,speed:.18,axis:"rotationZ",range:.035,phase:.2});
}
function addGears(t){for(let i=0;i<5;i++){const g=new THREE.Group();g.position.set((i-2)*2.4,1.4+(i%2)*1.3,-2);root.add(g);spinTargets.push({obj:g,speed:(i%2?-1:1)*(.22+i*.035)});const tor=mesh(new THREE.TorusGeometry(.8+i*.08,.13,8,32),material(i%2?t.leaf:t.leaf2,.35,.72),0,0,0,g);for(let k=0;k<12;k++){const tooth=mesh(new THREE.BoxGeometry(.22,.28,.2),material(t.accent,.3,.7),Math.cos(k*Math.PI/6)*(.88+i*.08),Math.sin(k*Math.PI/6)*(.88+i*.08),0,g);tooth.rotation.z=k*Math.PI/6}targets.push({obj:g,phase:i*.5,amp:.5})}}
function addFlag(t){
 mesh(new THREE.CylinderGeometry(.045,.06,7,8),material(0xb5a18a),-2,2,0);
 const flagGeo=new THREE.PlaneGeometry(3.8,2.3,32,18),position=flagGeo.attributes.position,base=new Float32Array(position.array);
 position.setUsage(THREE.DynamicDrawUsage);
 mesh(flagGeo,new THREE.MeshStandardMaterial({color:t.leaf,side:THREE.DoubleSide,roughness:.72,metalness:.06}),0,4.2,0);
 const starMaterial=new THREE.MeshStandardMaterial({color:0xffd34f,emissive:0xc17a16,emissiveIntensity:1.05,roughness:.38,metalness:.1,side:THREE.DoubleSide});
 const makeStar=(outer)=>{
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?outer*.43:outer,x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);}
  shape.closePath();return new THREE.ShapeGeometry(shape);
 };
 const stars=[];
 const starPositions=[[-1.0,.42,.24],[-.46,.7,.13],[-.2,.48,.13],[-.2,.16,.13],[-.49,-.08,.13]];
 for(let i=0;i<starPositions.length;i++){const [x,y,r]=starPositions[i],geometry=makeStar(r),obj=mesh(geometry,starMaterial,x,4.2+y,.08);if(i>0)obj.rotation.z=Math.atan2(.42-y,-1.0-x)+Math.PI/2;stars.push({obj,x,y});}
 flagSystem={geometry:flagGeo,base,stars};
}
function clearScene(){if(root){scene.remove(root);root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}})}if(fireworksTexture)fireworksTexture.dispose();fireworksTexture=null;root=new THREE.Group();scene.add(root);targets=[];particles=null;particleVel=null;fireworksSystem=null;waterSystem=null;flagSystem=null;driftTargets=[];spinTargets=[];fallingLeaves=[]}
function setScene(id){if(!THEMES[id])return;active=id;const t=THEMES[id];clearScene();addLights(t);makeGround(t);if(t.kind==="maple"){addMaple(t);addFallingMapleLeaves(t);}if(t.kind==="christmas")addChristmas(t);if(t.kind==="spring")addSpringScene(t);if(t.kind==="lantern")addLanternFestival(t);if(t.kind==="moon")addMoon(t);if(t.kind==="boat")addBoat(t);if(t.kind==="gears")addGears(t);if(t.kind==="flag")addFlag(t);if(t.kind==="fireworks"){addFireworksTown(t);initFireworks();}if(t.kind!=="boat")makeParticles(t,t.kind==="christmas"?"snow":t.kind==="fireworks"?"fireworks":"dust");updateCopy(t);document.body.dataset.theme=id;document.querySelectorAll(".theme-button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.theme===id)));$("scene-status").textContent="WEBGL SCENE · "+t.label+" · "+renderer.info.render.calls+" DRAWS"}
function updateCopy(t){$("eyebrow").textContent=t.eyebrow;$("headline").innerHTML=t.title[0]+"<br><em>"+t.title[1]+"</em>";$("description").textContent=t.description;const c=t.countdown?nextCountdown(t.countdown):null;$("countdown").hidden=!c;if(c){$("count-label").textContent=c.label;$("count-value").textContent=String(c.days).padStart(3,"0")+" DAYS"}}
function buildDock(){const list=$("theme-list");for(const id of ORDER){const b=document.createElement("button");b.type="button";b.className="theme-button";b.dataset.theme=id;b.textContent=THEMES[id].label;b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>{auto=false;$("auto-theme").setAttribute("aria-pressed","false");setScene(id)});list.append(b)}$("auto-theme").addEventListener("click",()=>{auto=true;$("auto-theme").setAttribute("aria-pressed","true");setScene(selectTheme(new Date()))})}
function animate(ms){if(paused){raf=0;return;}raf=requestAnimationFrame(animate);if(ms-lastFrame<30)return;lastFrame=ms;const dt=Math.min(clock.getDelta(),.05),time=clock.elapsedTime;root.rotation.y+=(mouseTarget.x*.12-root.rotation.y)*.025;root.rotation.x+=(mouseTarget.y*.05-root.rotation.x)*.025;for(const x of targets){x.obj.position.y+=Math.sin(time+x.phase)*x.amp*dt; if(x.obj.rotation)x.obj.rotation.y+=dt*.08}if(particles){const a=particles.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)+particleVel[i*3+1]*dt;let x=a.getX(i)+particleVel[i*3]*dt;if(y>10)y=-2;if(y< -2)y=10;if(x>14)x=-14;if(x< -14)x=14;a.setXYZ(i,x,y,a.getZ(i)+particleVel[i*3+2]*dt)}a.needsUpdate=true}if(fireworksSystem)updateFireworks(dt);
 if(waterSystem){
  const attr=waterSystem.geometry.attributes.position,base=waterSystem.base;
  for(let i=0;i<attr.count;i++){const p=i*3,x=base[p],y=base[p+1];const wave=Math.sin(x*.42+time*1.45)*.115+Math.cos(y*.68-time*1.1)*.07+Math.sin((x+y)*.24-time*.7)*.045;attr.setZ(i,wave);}
  attr.needsUpdate=true;waterSystem.boat.position.x=waterSystem.baseX+Math.sin(time*.34)*.42;waterSystem.boat.position.y=-.14+Math.sin(time*1.4)*.055;document.body.dataset.waterTicks=String(Number(document.body.dataset.waterTicks||0)+1);
 }
 if(flagSystem){
  const attr=flagSystem.geometry.attributes.position,base=flagSystem.base;
  for(let i=0;i<attr.count;i++){const p=i*3,x=base[p],y=base[p+1],weight=Math.max(0,(x+1.9)/3.8);attr.setZ(i,Math.sin(time*2.1-x*1.55+y*.52)*.26*weight+Math.sin(time*1.15-x*.65)*.09*weight);}
  attr.needsUpdate=true;flagSystem.geometry.computeVertexNormals();document.body.dataset.flagTicks=String(Number(document.body.dataset.flagTicks||0)+1);
  for(const star of flagSystem.stars){const weight=Math.max(0,(star.x+1.9)/3.8);star.obj.position.z=.06+Math.sin(time*2.1-star.x*1.55+star.y*.52)*.26*weight;}
 }
 if(driftTargets.length)document.body.dataset.driftTicks=String(Number(document.body.dataset.driftTicks||0)+1);
 for(const spin of spinTargets)spin.obj.rotation.z+=spin.speed*dt;
 if(spinTargets.length)document.body.dataset.gearTicks=String(Number(document.body.dataset.gearTicks||0)+1);
 for(const leaf of fallingLeaves){
  const obj=leaf.obj;obj.position.y-=leaf.speed*dt;obj.position.x+=(Math.sin(time+leaf.phase)*leaf.drift+mouseTarget.x*.12)*dt;
  obj.rotation.z+=leaf.spin*dt;obj.rotation.x+=Math.sin(time+leaf.phase)*.08*dt;
  if(obj.position.y< -2.2){obj.position.y=5.8+Math.random()*2;obj.position.x=leaf.nextX();obj.position.z=1+Math.random()*3;}
 }
 if(fallingLeaves.length)document.body.dataset.mapleLeafTicks=String(Number(document.body.dataset.mapleLeafTicks||0)+1);
 for(const drift of driftTargets){
  const obj=drift.obj,phase=time+(drift.phase||0),axis=drift.axis||"x";
  if(axis==="rotationZ")obj.rotation.z=Math.sin(phase*drift.speed)*drift.range;
  else if(drift.wrap){obj.position.x+=drift.speed*dt;if(obj.position.x>drift.range)obj.position.x=-drift.range;}
  else obj.position[axis]=(drift.base??0)+Math.sin(phase*drift.speed)*drift.range;
 }
 camera.position.x+=(mouseTarget.x*.8-camera.position.x)*.02;camera.position.y+=(3+mouseTarget.y*.35-camera.position.y)*.02;camera.lookAt(0,.7,-1);renderer.render(scene,camera);$("scene-status").textContent="WEBGL SCENE · "+THEMES[active].label+" · "+renderer.info.render.calls+" DRAWS";if(document.body.dataset.sceneReady!=="true")document.body.dataset.sceneReady="true";document.body.dataset.drawCalls=String(renderer.info.render.calls);}
function resize(){if(!renderer)return;const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);renderer.setPixelRatio(Math.min(devicePixelRatio||1,w<700?1.25:1.65));camera.aspect=w/h;camera.updateProjectionMatrix()}
function boot(){try{const canvas=$("world");renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>700,alpha:false,powerPreference:"low-power"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,100);camera.position.set(0,3,15);clock=new THREE.Clock();buildDock();const requested=new URLSearchParams(location.search).get("theme");setScene(ORDER.includes(requested)?requested:selectTheme(new Date()));if(!matchMedia("(prefers-reduced-motion: reduce)").matches)animate(0);else{$("motion-toggle").textContent="MOTION REDUCED";renderer.render(scene,camera);document.body.dataset.sceneReady="true"}addEventListener("resize",resize,{passive:true});addEventListener("pointermove",e=>{mouseTarget.x=clamp(e.clientX/innerWidth*2-1,-1,1);mouseTarget.y=clamp(1-e.clientY/innerHeight*2,-1,1)},{passive:true});$("motion-toggle").addEventListener("click",()=>{paused=!paused;$("motion-toggle").textContent=paused?"RESUME MOTION":"PAUSE MOTION";$("motion-toggle").setAttribute("aria-pressed",String(paused));if(paused){cancelAnimationFrame(raf);raf=0;clock.stop()}else{clock.start();lastFrame=0;if(!raf)animate(0)}});setInterval(()=>{if(auto){const id=selectTheme(new Date());if(id!==active)setScene(id);else if(THEMES[id].countdown)updateCopy(THEMES[id])}},60000);document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;clock.stop()}else if(!paused&&!matchMedia("(prefers-reduced-motion: reduce)").matches){clock.start();lastFrame=0;animate(0)}});if(matchMedia("(prefers-reduced-motion: reduce)").matches){$("motion-toggle").textContent="MOTION REDUCED";$("motion-toggle").disabled=true}}catch(error){console.error("3D scene failed:",error);$("fallback").hidden=false;$("world").hidden=true;$("scene-status").textContent="REDUCED VISUAL MODE";document.body.dataset.sceneReady="fallback"}}
boot();
