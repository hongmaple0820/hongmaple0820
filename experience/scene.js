import * as THREE from "three";
import { createSparkPool, spawnBurst, stepSparkPool, sparkFade } from "./fireworks-core.mjs";
import { WORKS } from "./works-data.mjs";
import { createAudioEngine } from "./audio.mjs";

/* ------------------------------------------------------------------ *
 * Themes: nine seasonal worlds plus the works constellation.
 * ------------------------------------------------------------------ */
const THEMES = {
 maple:{label:"MAPLE",eyebrow:"HONGMAPLE · SIGNATURE WORLD",title:["A world in","quiet motion."],description:"A living maple landscape. Drag to orbit, scroll to zoom, and click the tree to shake its leaves loose.",bg:0x101923,fog:0x1c3038,ground:0x14201d,leaf:0xc85e43,leaf2:0xe59a63,accent:0xe9b68a,kind:"maple",hint:"CLICK THE MAPLE TREE TO SHAKE ITS LEAVES · DRAG TO ORBIT · SCROLL TO ZOOM"},
 newyear:{label:"NEW YEAR",eyebrow:"NEW YEAR · A NEW CHAPTER",title:["The next","chapter begins."],description:"A midnight horizon, layered fireworks and a live countdown. Click the sky to launch your own burst — hold to charge it.",bg:0x101a2c,fog:0x263d59,ground:0x101c29,leaf:0xf5b85c,leaf2:0xf4d48b,accent:0xffe8bd,kind:"fireworks",countdown:"year",hint:"CLICK TO LAUNCH · HOLD TO CHARGE · DRAG TO ORBIT · SCROLL TO ZOOM"},
 christmas:{label:"CHRISTMAS",eyebrow:"WINTER LIGHTS · DECEMBER",title:["A little","winter magic."],description:"A sculptural evergreen, warm lights and slow snow. Click the tree for a snow shower.",bg:0x101d27,fog:0x233a43,ground:0x172a31,leaf:0x467a65,leaf2:0xc85e43,accent:0xf5d59b,kind:"christmas",hint:"CLICK THE TREE FOR A SNOW SHOWER · DRAG TO ORBIT"},
 spring:{label:"SPRING FESTIVAL",eyebrow:"LUNAR NEW YEAR · SPRING",title:["A season","of reunion."],description:"Lanterns rise above a distant city as light and celebration fill the night. Click the sky for fireworks — hold to charge.",bg:0x29171c,fog:0x54252a,ground:0x281b20,leaf:0xd84d3e,leaf2:0xf0b75d,accent:0xffd58a,kind:"spring",countdown:"spring",hint:"CLICK SKY FOR FIREWORKS · HOLD TO CHARGE · DRAG TO ORBIT"},
 lantern:{label:"LANTERN",eyebrow:"LANTERN FESTIVAL · GLOW",title:["Light finds","its way home."],description:"A river of reflections, suspended lanterns and soft golden light. Click the water to send out ripples.",bg:0x171d31,fog:0x303750,ground:0x151d2b,leaf:0xe3a44e,leaf2:0xd95c45,accent:0xffd88e,kind:"lantern",hint:"CLICK THE WATER TO SEND RIPPLES · DRAG TO ORBIT"},
 mayday:{label:"MAY DAY",eyebrow:"MAY DAY · MAKE SOMETHING",title:["Built by","many hands."],description:"A kinetic study of craft, structure and the quiet beauty of things made well. Click to spin the gears.",bg:0x18232a,fog:0x31433e,ground:0x1b2a29,leaf:0xd77b4e,leaf2:0xe2b66e,accent:0xb9c7b2,kind:"gears",hint:"CLICK TO SPIN THE GEARS FASTER · DRAG TO ORBIT"},
 dragonboat:{label:"DRAGON BOAT",eyebrow:"DRAGON BOAT · RIVER LIGHT",title:["Move with","the current."],description:"A dragon boat glides across layered water, leaving ripples in the evening light. Click the river to disturb it.",bg:0x10232b,fog:0x234b52,ground:0x102b32,leaf:0xd66c4d,leaf2:0xe9b36b,accent:0x9dd3ca,kind:"boat",hint:"CLICK THE RIVER TO MAKE RIPPLES · DRAG TO ORBIT"},
 midautumn:{label:"MID-AUTUMN",eyebrow:"MID-AUTUMN · UNDER ONE MOON",title:["Under the","same moon."],description:"A luminous moon above distant hills, with clouds moving across a quiet night. Click anywhere to scatter moonlight.",bg:0x151c31,fog:0x303c58,ground:0x172033,leaf:0xe7bd78,leaf2:0xb4c4d8,accent:0xffe6b0,kind:"moon",hint:"CLICK TO SCATTER MOONLIGHT · DRAG TO ORBIT"},
 national:{label:"NATIONAL DAY",eyebrow:"NATIONAL DAY · HORIZON",title:["A wider","horizon."],description:"A city of light, a rising flag and a long view toward the future. Click the sky to celebrate with fireworks — hold to charge.",bg:0x211a25,fog:0x53323a,ground:0x241c27,leaf:0xc94c3f,leaf2:0xe6aa62,accent:0xf2d39c,kind:"flag",hint:"CLICK TO LAUNCH · HOLD TO CHARGE · DRAG TO ORBIT"},
 works:{label:"WORKS",eyebrow:"WORKS · CONSTELLATION",title:["Seven worlds,","one orbit."],description:"Every star is a shipped project. Hover to read its name, click to open its card, drag to orbit the constellation.",bg:0x0c1322,fog:0x1a2740,ground:0x0e1829,leaf:0x9fc4ff,leaf2:0xffc37a,accent:0xdfe9ff,kind:"works",hint:"CLICK A STAR TO OPEN ITS PROJECT · DRAG TO ORBIT · SCROLL TO ZOOM"}
};
const WORLD_ORDER=["maple","newyear","christmas","spring","lantern","mayday","dragonboat","midautumn","national"];
const ORDER=[...WORLD_ORDER,"works"];
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const TAU=Math.PI*2;

/* ------------------------------------------------------------------ *
 * Calendar helpers: China Standard Time, lunar-aware auto selection.
 * ------------------------------------------------------------------ */
const lunarFmt=new Intl.DateTimeFormat("en-u-ca-chinese",{month:"numeric",day:"numeric",timeZone:"Asia/Shanghai"});
function lunarParts(date){
 const p=Object.fromEntries(lunarFmt.formatToParts(date).map(x=>[x.type,x.value]));
 return {month:Number(String(p.month||"").replace(/^M/,"")),day:Number(p.day)};
}
function dateAt(y,m,d){return new Date(Date.UTC(y,m-1,d,4));}
function daysBetween(a,b){return Math.max(0,Math.ceil((Date.UTC(b.getUTCFullYear(),b.getUTCMonth(),b.getUTCDate())-Date.UTC(a.getUTCFullYear(),a.getUTCMonth(),a.getUTCDate()))/86400000));}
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
 if(kind==="year"){const t=dateAt(current+1,1,1);return {label:"DAYS TO THE NEW YEAR",days:daysBetween(now,t)};}
 for(let i=0;i<400;i++){const d=new Date(now.getTime()+i*86400000);const l=lunarParts(d);if(l.month===1&&l.day===1&&i>0)return {label:"DAYS TO LUNAR NEW YEAR",days:i};}
 return null;
}

/* ------------------------------------------------------------------ *
 * Globals & tiny helpers.
 * ------------------------------------------------------------------ */
let renderer,scene,camera,clock,root,fxLayer,sky,starField,raf=0,paused=false,active="maple",auto=true,lastFrame=0;
let glowTexture=null,leafTexture=null,fireworksTexture=null;
const targets=[],spinTargets=[],driftTargets=[],fallingLeaves=[];
let particles=null,particleVel=null,particleKind="dust";
let sparkFx=null,fireworksSystem=null,trailFx=null;
let waterSystem=null,flagSystem=null,treeState=null,gearsState=null,worksCore=null;
let ballState=null;
const ripples=[],flashes=[];
const pickables=[],workPickables=[],workNodes=[];
const giftPickables=[],giftPops=[];
let treeAnchor=null,trailClock=0,flagBoost=0,frameTick=0,userTone=0,sceneBooted=false;
const mouseTarget=new THREE.Vector2(),cursor={x:0,y:0,seen:false};
let hoveredWork=null;
const audio=createAudioEngine();
const hold={active:false,t0:0};
const raycaster=new THREE.Raycaster();
const trailPlane=new THREE.Plane(new THREE.Vector3(0,0,1),1.5);
const clickPlane=new THREE.Plane(new THREE.Vector3(0,0,1),1.5);
const tmpV=new THREE.Vector3(),tmpV2=new THREE.Vector3();
const orbit={yaw:0,pitch:0,dist:0,tYaw:0,tPitch:0,tDist:0,vYaw:0,vPitch:0,dragging:false,pointers:new Map(),pinchStart:0,moved:0,baseDist:16.4};

const material=(color,roughness=.8,metalness=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...extra});
function mesh(geo,mat,x,y,z,group=root){const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);group.add(o);return o;}
function bump(key,delta=1){document.body.dataset[key]=String(Number(document.body.dataset[key]||0)+delta);}

/* ------------------------------------------------------------------ *
 * Procedural textures: glow sprite, spark point, maple leaf.
 * ------------------------------------------------------------------ */
function createGlowTexture(){
 const size=64,c=document.createElement("canvas");c.width=c.height=size;
 const ctx=c.getContext("2d"),g=ctx.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
 g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.28,"rgba(255,255,255,.62)");g.addColorStop(.62,"rgba(255,255,255,.14)");g.addColorStop(1,"rgba(255,255,255,0)");
 ctx.fillStyle=g;ctx.fillRect(0,0,size,size);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;return tex;
}
function createLeafTexture(){
 const size=128,c=document.createElement("canvas");c.width=c.height=size;
 const ctx=c.getContext("2d");ctx.translate(size/2,size/2+4);ctx.fillStyle="#ffffff";
 // Five-lobed maple silhouette built from a polar profile: crisp, symmetric, readable at 64px.
 ctx.beginPath();
 const steps=120,rMax=size*.46;
 for(let i=0;i<=steps;i++){
  const a=(i/steps)*TAU, lobe=Math.abs(Math.cos(2.5*(a-Math.PI/2)));
  const r=rMax*(.42+.58*Math.pow(lobe,1.35));
  const x=Math.cos(a-Math.PI/2)*r,y=Math.sin(a-Math.PI/2)*r*.96;
  if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
 }
 ctx.closePath();ctx.fill();
 ctx.fillRect(-2.4,size*.28,4.8,size*.2);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;return tex;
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
function glowSprite(color,scale,opacity=.7){
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture,color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
 sprite.scale.set(scale,scale,1);return sprite;
}

/* ------------------------------------------------------------------ *
 * Sky, stars, lighting and ground.
 * ------------------------------------------------------------------ */
function addLights(t){
 scene.background=new THREE.Color(t.bg);scene.fog=new THREE.FogExp2(t.fog,.016);
 root.add(new THREE.HemisphereLight(0xc7d9e7,0x17151b,1.25));
 const key=new THREE.DirectionalLight(t.accent,2.5);key.position.set(-5,9,7);root.add(key);
 const rim=new THREE.PointLight(t.leaf,26,24);rim.position.set(5,3,-2);root.add(rim);
}
function makeSky(t){
 const geo=new THREE.SphereGeometry(70,32,20);
 const mat=new THREE.ShaderMaterial({
  side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{uTop:{value:new THREE.Color(t.bg)},uHorizon:{value:new THREE.Color(t.fog)},uGlow:{value:new THREE.Color(t.accent)}},
  vertexShader:"varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader:"varying vec3 vPos; uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlow; void main(){ float h=normalize(vPos).y; vec3 c=mix(uHorizon,uTop,smoothstep(-0.08,0.42,h)); c=mix(c,uTop,smoothstep(0.42,0.95,h)); float band=exp(-pow((h-0.02)*5.5,2.0)); c+=uGlow*band*0.12; gl_FragColor=vec4(c,1.0); }"
 });
 const dome=new THREE.Mesh(geo,mat);dome.renderOrder=-10;root.add(dome);sky=dome;
}
function addStars(t){
 const count=170,pos=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  const a=Math.random()*TAU,e=Math.random()*.78+.06,r=56;
  pos[i*3]=Math.cos(a)*Math.cos(e)*r;pos[i*3+1]=Math.sin(e)*r;pos[i*3+2]=Math.sin(a)*Math.cos(e)*r;
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
 const mat=new THREE.PointsMaterial({color:t.accent,size:.95,map:glowTexture,transparent:true,opacity:.62,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,fog:false,sizeAttenuation:true});
 starField=new THREE.Points(geo,mat);starField.frustumCulled=false;root.add(starField);
}
function makeGround(t){
 mesh(new THREE.PlaneGeometry(120,120),material(t.ground,1),0,-1.45,0).rotation.x=-Math.PI/2;
 // Warm horizon haze behind the scene; pure additive light, no extra draw cost beyond one sprite.
 const haze=glowSprite(t.leaf,1,.12);haze.scale.set(46,14,1);haze.position.set(0,.6,-14);root.add(haze);
}
function makeParticles(t,kind){
 particleKind=kind;
 const count=kind==="snow"?190:kind==="fireworks"?48:kind==="spray"?60:kind==="petal"?70:130;
 const pos=new Float32Array(count*3);particleVel=new Float32Array(count*3);
 for(let i=0;i<count;i++){
  pos[i*3]=rand(-12,12);pos[i*3+1]=rand(-2,9);pos[i*3+2]=rand(-9,3);
  particleVel[i*3]=rand(-.22,.22);
  particleVel[i*3+1]=kind==="snow"?-rand(.3,.75):kind==="petal"?-rand(.18,.4):kind==="spray"?rand(.12,.4):rand(.06,.26);
  particleVel[i*3+2]=rand(-.12,.12);
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
 const size=kind==="snow"?.26:kind==="petal"?.2:kind==="fireworks"?.14:.2;
 const mat=new THREE.PointsMaterial({color:kind==="petal"?0xf3c26d:t.accent,size,map:glowTexture,transparent:true,opacity:kind==="snow"?.85:.6,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,sizeAttenuation:true});
 particles=new THREE.Points(geo,mat);particles.frustumCulled=false;root.add(particles);
}

/* ------------------------------------------------------------------ *
 * Fireworks: shared spark pool + rocket trails + user-triggered bursts.
 * ------------------------------------------------------------------ */
function initSparkFx(){
 fireworksTexture=createSparkTexture();
 const capacity=640,pool=createSparkPool(capacity);
 const geometry=new THREE.BufferGeometry(),positions=new Float32Array(capacity*3),colors=new Float32Array(capacity*3);
 geometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
 geometry.setAttribute("color",new THREE.BufferAttribute(colors,3));
 const sparkPoints=new THREE.Points(geometry,new THREE.PointsMaterial({color:0xffffff,size:.36,map:fireworksTexture,vertexColors:true,transparent:true,opacity:1,alphaTest:.003,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true,toneMapped:false}));
 sparkPoints.frustumCulled=false;fxLayer.add(sparkPoints);
 sparkFx={pool,geometry,positions,colors,points:sparkPoints,palette:[0xffe7a1,0xffb55e,0xff684e,0xffe8df,0x9fd8ff].map(c=>new THREE.Color(c))};
}
function initTrail(){
 const MAX=96,geo=new THREE.BufferGeometry();
 const pos=new Float32Array(MAX*3).fill(-100),col=new Float32Array(MAX*3);
 geo.setAttribute("position",new THREE.BufferAttribute(pos,3));geo.setAttribute("color",new THREE.BufferAttribute(col,3));
 const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:.34,map:fireworksTexture,vertexColors:true,transparent:true,opacity:.95,alphaTest:.003,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true,toneMapped:false}));
 pts.frustumCulled=false;fxLayer.add(pts);
 trailFx={geo,pos,col,items:Array.from({length:MAX},()=>({life:0,age:0,x:0,y:0,z:0,vx:0,vy:0,vz:0})),cursor:0};
}
function initFireworks(){
 const rocketCount=5,trailSteps=9,pool=sparkFx.pool;
 const rocketPositions=new Float32Array(rocketCount*3);
 const rocketGeometry=new THREE.BufferGeometry();rocketGeometry.setAttribute("position",new THREE.BufferAttribute(rocketPositions,3));
 const rocketPoints=new THREE.Points(rocketGeometry,new THREE.PointsMaterial({color:0xfff0c4,size:.22,map:fireworksTexture,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));rocketPoints.frustumCulled=false;fxLayer.add(rocketPoints);
 const trailPositions=new Float32Array(rocketCount*trailSteps*3),trailColors=new Float32Array(rocketCount*trailSteps*3);
 const trailGeometry=new THREE.BufferGeometry();
 trailGeometry.setAttribute("position",new THREE.BufferAttribute(trailPositions,3));
 trailGeometry.setAttribute("color",new THREE.BufferAttribute(trailColors,3));
 const trailPoints=new THREE.Points(trailGeometry,new THREE.PointsMaterial({size:.12,vertexColors:true,transparent:true,opacity:.82,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));trailPoints.frustumCulled=false;fxLayer.add(trailPoints);
 document.body.dataset.fireworkBursts="0";
 fireworksSystem={pool,rocketGeometry,trailGeometry,bursts:0,rockets:Array.from({length:rocketCount},()=>({active:false,x:0,y:0,z:0,vx:0,vy:0,vz:0})),trailSteps,spawnIn:.18};
}
function launchFirework(system){
 const r=system.rockets.find(item=>!item.active);if(!r)return;
 r.active=true;r.x=rand(-6,6);r.y=-1.15;r.z=rand(-4.5,-2.2);
 r.vx=rand(-.25,.25);r.vy=5.15+rand(0,1.05);r.vz=rand(-.11,.11);
 audio.rocket(clamp(r.x/8,-.9,.9));
}
function updateFireworks(dt){
 const s=fireworksSystem;if(!s)return;
 s.spawnIn-=dt;if(s.spawnIn<=0){launchFirework(s);s.spawnIn=.52+Math.random()*.55;}
 const gravity=2.55,rocketAttr=s.rocketGeometry.attributes.position,trailPos=s.trailGeometry.attributes.position,trailCol=s.trailGeometry.attributes.color;
 const steps=s.trailSteps;
 for(let i=0;i<s.rockets.length;i++){
  const r=s.rockets[i];
  if(r.active){r.x+=r.vx*dt;r.y+=r.vy*dt;r.z+=r.vz*dt;r.vy-=gravity*dt;if(r.vy<=0){spawnBurst(s.pool,[r.x,r.y,r.z],132+Math.floor(Math.random()*48));spawnFlash(tmpV.set(r.x,r.y,r.z),0xffe7a1,5.4);audio.explosion(clamp(r.x/8,-.9,.9),{size:.82+Math.random()*.3,kind:Math.floor(Math.random()*5)});s.bursts+=1;document.body.dataset.fireworkBursts=String(s.bursts);r.active=false;}}
  if(r.active){
   rocketAttr.setXYZ(i,r.x,r.y,r.z);
   for(let k=0;k<steps;k++){const age=k*.045,fade=1-k/steps,index=i*steps+k;trailPos.setXYZ(index,r.x-r.vx*age,r.y-r.vy*age+.5*gravity*age*age,r.z-r.vz*age);trailCol.setXYZ(index,fade,fade*.72,fade*.35);}
  }else{
   rocketAttr.setXYZ(i,0,-100,0);
   for(let k=0;k<steps;k++){const index=i*steps+k;trailPos.setXYZ(index,0,-100,0);trailCol.setXYZ(index,0,0,0);}
  }
 }
 rocketAttr.needsUpdate=true;trailPos.needsUpdate=true;trailCol.needsUpdate=true;
}
function updateSparkFx(dt,gravity=2.05){
 if(!sparkFx)return;
 const {pool,geometry,positions,colors}=sparkFx;
 stepSparkPool(pool,dt,gravity);
 for(let i=0;i<pool.capacity;i++){
  if(pool.age[i]>=pool.lifetime[i]){positions[i*3+1]=-100;colors[i*3]=0;colors[i*3+1]=0;colors[i*3+2]=0;continue;}
  const p=i*3,tint=sparkFx.palette[pool.tone[i]],fade=sparkFade(pool,i);
  positions[p]=pool.positions[p];positions[p+1]=pool.positions[p+1];positions[p+2]=pool.positions[p+2];
  colors[p]=tint.r*fade;colors[p+1]=tint.g*fade;colors[p+2]=tint.b*fade;
 }
 geometry.attributes.position.needsUpdate=true;geometry.attributes.color.needsUpdate=true;
}
function spawnFlash(point,color,scale=4){
 let flash=flashes.find(f=>f.life<=0);
 if(!flash){
  if(flashes.length>=12)return;
  const sprite=glowSprite(color,scale,.9);fxLayer.add(sprite);flash={sprite,life:0,maxLife:1,tint:new THREE.Color(color)};flashes.push(flash);
 }
 flash.sprite.position.copy(point);flash.sprite.material.color.set(color);flash.sprite.visible=true;
 flash.maxLife=.5;flash.life=.5;flash.scale=scale;flash.sprite.scale.setScalar(scale);
}
function spawnRipple(point,color=0xbfe6e0){
 let ripple=ripples.find(r=>r.life<=0);
 if(!ripple){
  if(ripples.length>=6)return;
  const geo=new THREE.RingGeometry(.55,.72,56);
  const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const ring=new THREE.Mesh(geo,mat);ring.rotation.x=-Math.PI/2;fxLayer.add(ring);ripple={ring,life:0,maxLife:1};ripples.push(ripple);
 }
 ripple.ring.position.set(point.x,-1.16,point.z);ripple.ring.material.color.set(color);ripple.ring.visible=true;
 ripple.maxLife=1.15;ripple.life=1.15;ripple.ring.scale.setScalar(.6);
 audio.ripple(clamp(point.x/8,-.9,.9));
}
// Fireworks tinted per burst: a user-launched shell cycles through a 5-tone palette
// (gold, amber, red, teal, violet) so consecutive bursts in one salvo read as different flowers.
function spawnTintedBurst(point,count,toneIndex){
 const pool=sparkFx.pool,spawned=spawnBurst(pool,[point.x,point.y,point.z],count);
 for(let n=0;n<spawned;n++){const idx=(pool.cursor-1-n+pool.capacity*2)%pool.capacity;pool.tone[idx]=((toneIndex%5)+5)%5;}
 return spawned;
}
function popGift(gift){
 const world=new THREE.Vector3();gift.getWorldPosition(world);world.y+=.35;
 giftPops.push({obj:gift,life:.62});
 spawnBurst(sparkFx.pool,[world.x,world.y,world.z],70);
 spawnFlash(world,0xffd58a,3.2);
 audio.chime();bump("giftOpens");
}
function updateGiftPops(dt){
 for(let i=giftPops.length-1;i>=0;i--){
  const pop=giftPops[i];pop.life-=dt;
  const k=1-Math.max(0,pop.life)/.62;
  pop.obj.scale.setScalar(1+Math.sin(k*Math.PI)*.22);
  if(pop.life<=0){pop.obj.scale.setScalar(1);giftPops.splice(i,1);}
 }
}
function updateFxPools(dt){
 for(const flash of flashes){
  if(flash.life<=0){if(flash.sprite.visible)flash.sprite.visible=false;continue;}
  flash.life-=dt;const k=Math.max(0,flash.life/flash.maxLife);
  flash.sprite.material.opacity=Math.pow(k,1.7);flash.sprite.scale.setScalar(flash.scale*(1.7-k*.7));
 }
 for(const ripple of ripples){
  if(ripple.life<=0){if(ripple.ring.visible)ripple.ring.visible=false;continue;}
  ripple.life-=dt;const k=Math.max(0,ripple.life/ripple.maxLife);
  ripple.ring.material.opacity=k*k*.75;ripple.ring.scale.setScalar(.6+(1-k)*4.6);
 }
}

/* ------------------------------------------------------------------ *
 * Pointer trail: warm stardust that follows the cursor / finger.
 * ------------------------------------------------------------------ */
function emitTrail(clientX,clientY){
 if(!trailFx)return;
 trailClock+=1;
 const now=performance.now();
 if(now-(emitTrail.last||0)<26)return;emitTrail.last=now;
 const ndc=new THREE.Vector2((clientX/innerWidth)*2-1,-(clientY/innerHeight)*2+1);
 raycaster.setFromCamera(ndc,camera);
 if(!raycaster.ray.intersectPlane(trailPlane,tmpV))return;
 for(let n=0;n<2;n++){
  const item=trailFx.items[trailFx.cursor];trailFx.cursor=(trailFx.cursor+1)%trailFx.items.length;
  item.life=.85+Math.random()*.35;item.age=0;
  item.x=tmpV.x+rand(-.12,.12);item.y=tmpV.y+rand(-.12,.12);item.z=tmpV.z;
  item.vx=rand(-.16,.16);item.vy=rand(.12,.5);item.vz=rand(-.08,.08);
 }
}
function updateTrail(dt){
 if(!trailFx)return;
 const accent=new THREE.Color(THEMES[active].accent);
 for(let i=0;i<trailFx.items.length;i++){
  const it=trailFx.items[i],p=i*3;
  if(it.life<=0||it.age>=it.life){trailFx.pos[p+1]=-100;trailFx.col[p]=trailFx.col[p+1]=trailFx.col[p+2]=0;continue;}
  it.age+=dt;it.x+=it.vx*dt;it.y+=it.vy*dt;it.z+=it.vz*dt;it.vy*=(1-dt*.6);
  const fade=Math.max(0,1-it.age/it.life);
  trailFx.pos[p]=it.x;trailFx.pos[p+1]=it.y;trailFx.pos[p+2]=it.z;
  trailFx.col[p]=accent.r*fade;trailFx.col[p+1]=accent.g*fade;trailFx.col[p+2]=accent.b*fade;
 }
 trailFx.geo.attributes.position.needsUpdate=true;trailFx.geo.attributes.color.needsUpdate=true;
}

/* ------------------------------------------------------------------ *
 * Maple signature world: sculpted trunk, instanced leaf canopy,
 * falling leaves, a shaking tree and an interactive leaf-burst pool.
 * ------------------------------------------------------------------ */
function addMaple(t){
 const mobile=innerWidth<700,tree=new THREE.Group();
 tree.position.set(mobile?2.75:6.25,0,-1.2);
 tree.scale.setScalar(mobile?.58:.9);
 root.add(tree);
 const bark=material(0x4f382d,.94),barkLight=material(0x71503e,.88);
 let segY=0,segX=0;
 for(let i=0;i<4;i++){
  const h=1.42,rTop=.19-i*.03,rBot=.34-i*.04;
  const seg=mesh(new THREE.CylinderGeometry(rTop,rBot,h,12),i<2?bark:barkLight,segX,segY+h/2,0,tree);
  seg.rotation.z=-.06+i*.045;segY+=h*.965;segX+=(i%2?-.1:.1);
  if(i===1)treeAnchor=seg;
 }
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4+.35,len=2.35-i*.07;
  const b=mesh(new THREE.CylinderGeometry(.03,.105,len,7),bark,Math.cos(a)*.45,3.05+i*.2,Math.sin(a)*.45,tree);
  b.rotation.z=.86*(i%2?1:-1);b.rotation.y=a;
 }
 // Instanced leaf canopy: one draw call, five-lobed maple sprites, warm colour variation.
 const count=mobile?78:150,leafMat=new THREE.MeshBasicMaterial({map:leafTexture,transparent:true,alphaTest:.42,side:THREE.DoubleSide});
 const leaves=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),leafMat,count);
 const dummy=new THREE.Object3D(),c1=new THREE.Color(t.leaf),c2=new THREE.Color(t.leaf2),tint=new THREE.Color();
 for(let i=0;i<count;i++){
  const a=Math.random()*TAU,rr=Math.cbrt(Math.random()),u=Math.random()*2-1,sp=Math.sqrt(1-u*u);
  dummy.position.set(Math.cos(a)*sp*rr*3.5,4.15+u*rr*2.45,Math.sin(a)*sp*rr*2.65-.7);
  dummy.rotation.set(rand(-.95,.95),rand(-Math.PI,Math.PI),rand(-.7,.7));
  dummy.scale.setScalar(rand(.62,1.3));dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);
  tint.copy(Math.random()>.45?c1:c2).multiplyScalar(rand(.6,1.02));leaves.setColorAt(i,tint);
 }
 leaves.instanceMatrix.needsUpdate=true;if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;
 tree.add(leaves);
 const inner=glowSprite(0xff9a5c,mobile?4.4:5.8,.11);inner.position.set(0,4.2,-.9);tree.add(inner);
 initLeafBurst(t);
 pickables.push({type:"tree",object:tree});
 treeState={group:tree,shake:0,kind:"maple"};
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
 const nextX=()=>mobile?2.2+Math.random()*2.2:2.4+Math.random()*9;
 for(let i=0;i<count;i++){
  const group=new THREE.Group();
  const obj=mesh(geometry,mats[i%2],0,0,0,group);obj.rotation.z=Math.random()*.5-.25;
  const stem=mesh(stemGeometry,stemMat,0,-.57,.012,group);stem.rotation.z=(Math.random()-.5)*.12;
  group.position.set(nextX(),-1+Math.random()*9,-2.2-Math.random()*2.8);
  group.scale.setScalar(mobile?.24+Math.random()*.12:.34+Math.random()*.28);
  group.rotation.set((Math.random()-.5)*.45,(Math.random()-.5)*.5,Math.random()*Math.PI);
  root.add(group);
  fallingLeaves.push({obj:group,speed:.28+Math.random()*.38,drift:.2+Math.random()*.55,phase:Math.random()*TAU,spin:(Math.random()-.5)*.8,nextX});
 }
}
function initLeafBurst(t){
 const shape=new THREE.Shape();
 shape.moveTo(0,-.48);shape.bezierCurveTo(-.05,-.3,-.22,-.25,-.34,-.34);shape.bezierCurveTo(-.28,-.18,-.28,-.08,-.49,-.13);shape.bezierCurveTo(-.42,.03,-.31,.1,-.37,.29);shape.bezierCurveTo(-.18,.25,-.08,.34,0,.49);shape.bezierCurveTo(.08,.34,.18,.25,.37,.29);shape.bezierCurveTo(.31,.1,.42,.03,.49,-.13);shape.bezierCurveTo(.28,-.08,.28,-.18,.34,-.34);shape.bezierCurveTo(.22,-.25,.05,-.3,0,-.48);shape.closePath();
 const geometry=new THREE.ShapeGeometry(shape,6);
 const items=[];
 for(let i=0;i<28;i++){
  const mat=new THREE.MeshBasicMaterial({color:i%2?t.leaf2:t.leaf,side:THREE.DoubleSide,transparent:true,opacity:1});
  const m=new THREE.Mesh(geometry,mat);m.visible=false;fxLayer.add(m);
  items.push({mesh:m,active:false,life:0,vel:new THREE.Vector3(),spin:new THREE.Vector3()});
 }
 leafBurst={items,cursor:0};
}
let leafBurst=null;
function spawnLeafBurst(t,origin,count=22){
 if(!leafBurst)return;
 const center=origin||new THREE.Vector3();
 if(!origin&&treeState){
  const g=treeState.group;
  center.set(rand(-2.4,2.4),rand(3.1,5.4),rand(-1.6,1.2)-.6);
  g.localToWorld(center);
 }
 for(let i=0;i<count;i++){
  const it=leafBurst.items[leafBurst.cursor];leafBurst.cursor=(leafBurst.cursor+1)%leafBurst.items.length;
  it.active=true;it.life=rand(1.9,3.1);
  it.mesh.visible=true;it.mesh.material.color.set(Math.random()>.45?t.leaf:t.leaf2);it.mesh.material.opacity=1;
  it.mesh.position.set(center.x+rand(-.5,.5),center.y+rand(-.4,.4),center.z+rand(-.3,.3));
  it.mesh.scale.setScalar(rand(.26,.5)*(innerWidth<700?.8:1));
  it.vel.set(rand(-2.1,2.1),rand(.6,2.6),rand(-1.2,1.2));
  it.spin.set(rand(-3,3),rand(-3,3),rand(-2,2));
 }
}
function updateLeafBurst(dt){
 if(!leafBurst)return;
 for(const it of leafBurst.items){
  if(!it.active)continue;
  it.life-=dt;if(it.life<=0){it.active=false;it.mesh.visible=false;continue;}
  it.vel.y-=2.9*dt;it.vel.multiplyScalar(1-.55*dt);
  it.mesh.position.addScaledVector(it.vel,dt);
  it.mesh.rotation.x+=it.spin.x*dt;it.mesh.rotation.y+=it.spin.y*dt;it.mesh.rotation.z+=it.spin.z*dt;
  it.mesh.material.opacity=Math.min(1,it.life*1.6);
 }
}
function shakeTree(){
 if(!treeState)return;
 treeState.shake=1;
 if(treeState.kind==="maple"){
  spawnLeafBurst(THEMES.maple);bump("leafBursts");audio.leafShake();
 }else{
  treeState.group.getWorldPosition(tmpV);tmpV.y+=3.1;
  spawnBurst(sparkFx.pool,[tmpV.x,tmpV.y,tmpV.z],110);
  spawnFlash(tmpV,0xdff1ff,5.6);bump("snowBursts");audio.snowShower();
 }
}

/* ------------------------------------------------------------------ *
 * New Year: instanced skyline, glowing windows, rockets & fireworks.
 * ------------------------------------------------------------------ */
function addFireworksTown(t){
 const mobile=innerWidth<700;
 // Instanced buildings: one draw call for the whole skyline.
 const buildings=42,dummy=new THREE.Object3D();
 const bodyMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.82,metalness:.12});
 const bodies=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),bodyMat,buildings);
 const windows=[],low=new THREE.Color(0x131d31),high=new THREE.Color(0x2d4a6c),tint=new THREE.Color();
 for(let i=0;i<buildings;i++){
  const x=rand(-17,17),h=rand(1.1,mobile?2.7:4.3),w=rand(1.1,2.0),z=rand(-9.6,-6.4);
  dummy.position.set(x,-1.45+h/2,z);dummy.scale.set(w,h,1.25);dummy.rotation.set(0,0,0);dummy.updateMatrix();bodies.setMatrixAt(i,dummy.matrix);
  tint.copy(low).lerp(high,rand(.1,.65));bodies.setColorAt(i,tint);
  const rows=Math.max(2,Math.floor(h/.42));
  for(let row=0;row<rows;row++)for(let col=0;col<3;col++)if(Math.random()>.28)windows.push([x+(col-1)*w*.28,-1.45+.28+row*.4,z+.64]);
 }
 bodies.instanceMatrix.needsUpdate=true;if(bodies.instanceColor)bodies.instanceColor.needsUpdate=true;root.add(bodies);
 // Warm windows as one additive instanced quad field.
 const winMat=new THREE.MeshBasicMaterial({color:0xffcf83,toneMapped:false});
 const winMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(.13,.17),winMat,windows.length);
 for(let i=0;i<windows.length;i++){dummy.position.set(windows[i][0],windows[i][1],windows[i][2]);dummy.scale.set(1,1,1);dummy.updateMatrix();winMesh.setMatrixAt(i,dummy.matrix);}
 winMesh.instanceMatrix.needsUpdate=true;winMesh.frustumCulled=false;root.add(winMesh);
 for(let i=0;i<9;i++){const g=glowSprite(i%2?0xffc27a:0xffe2a8,rand(1.4,2.6),.18);g.position.set(rand(-13,13),rand(-1.1,.5),-6.1);root.add(g);}
}
function addChristmas(t){
 const mobile=innerWidth<700;
 const tree=new THREE.Group();tree.position.set(mobile?1.75:4.6,mobile?.32:0,-1.6);tree.scale.setScalar(mobile?.6:.86);root.add(tree);
 mesh(new THREE.CylinderGeometry(.22,.35,2.8,12),material(0x6b4430,.9),0,-.1,0,tree);
 for(let i=0;i<5;i++){
  const cone=mesh(new THREE.ConeGeometry(2.7-i*.43,2.2,12),material(i%2?0x265544:0x1b4238,.86),0,-.2+i*.68+i*.18,0,tree);
  cone.rotation.y=i*.35;
 }
 // A continuous warm-gold garland follows the tree's silhouette.
 const garlandPoints=[];
 for(let i=0;i<=180;i++){
  const p=i/180,y=-1.05+p*3.55,turn=p*3.15*Math.PI,r=2.35-p*1.62;
  garlandPoints.push(new THREE.Vector3(Math.cos(turn)*r,y,Math.sin(turn)*r));
 }
 const garlandCurve=new THREE.CatmullRomCurve3(garlandPoints);
 mesh(new THREE.TubeGeometry(garlandCurve,220,.035,7,false),new THREE.MeshStandardMaterial({color:0xe3b66f,emissive:0x986022,emissiveIntensity:.7,metalness:.62,roughness:.34}),0,0,0,tree);
 // Instanced warm lights keep dozens of bulbs in a single draw call.
 const bulbGeometry=new THREE.SphereGeometry(.075,8,8);
 const bulbMaterial=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffc27a,emissiveIntensity:1.55,roughness:.25});
 const bulbs=new THREE.InstancedMesh(bulbGeometry,bulbMaterial,70),dummy=new THREE.Object3D();
 const palette=[0xffd58a,0xe8a16d,0xf4e2bd,0xc85e43];
 for(let i=0;i<70;i++){
  const y=-.82+Math.random()*3.75,r=(2.35-(y+1.05)*.46)*(.78+Math.random()*.18),a=Math.random()*TAU;
  dummy.position.set(Math.cos(a)*r,y,Math.sin(a)*r);dummy.scale.setScalar(.72+Math.random()*.5);dummy.updateMatrix();bulbs.setMatrixAt(i,dummy.matrix);
  bulbs.setColorAt(i,new THREE.Color(palette[i%palette.length]));
 }
 bulbs.instanceMatrix.needsUpdate=true;if(bulbs.instanceColor)bulbs.instanceColor.needsUpdate=true;tree.add(bulbs);
 // Additive sparkle sprites along the silhouette: reads as glow without a post-processing pass.
 for(let i=0;i<7;i++){
  const p=i/6,y=-.5+p*3.2,r=(2.35-(y+1.05)*.44)*.92,a=i*2.4+Math.random()*.5;
  const spark=glowSprite(i%2?0xffd58a:0xffb45e,rand(.55,.95),.55);spark.position.set(Math.cos(a)*r,y,Math.sin(a)*r);tree.add(spark);
 }
 // Soft bloom proxy around the tree and a halo behind the star.
 const warm=glowSprite(0xffcf8e,6.4,.2);warm.position.set(0,1.4,-.6);tree.add(warm);
 const gold=material(t.accent,.3,.45),star=mesh(new THREE.OctahedronGeometry(.42),gold,0,2.9,0,tree);targets.push({obj:star,phase:0,amp:.12});
 const starGlow=glowSprite(0xfff0c8,2.6,.75);starGlow.position.set(0,2.9,0);tree.add(starGlow);
 // Wrapped gifts ground the foreground.
 const giftColors=[0x9c3e38,0xd3ad6b,0x315b50];
 for(let i=0;i<3;i++){
  const g=new THREE.Group(),x=-1.7+i*1.2,z=2.95+(i%2)*.22,size=.72+(i%2)*.14;
  g.position.set(x,-1.28,z);tree.add(g);giftPickables.push(g);
  const boxMaterial=material(giftColors[i],.42,.16),ribbonMaterial=material(i===1?0x8e3d36:0xe8d3a8,.35,.28);
  mesh(new THREE.BoxGeometry(size,size*.78,size*.72),boxMaterial,0,size*.39,0,g);
  mesh(new THREE.BoxGeometry(size*.13,size*.8,size*.76),ribbonMaterial,0,size*.39,0,g);
  mesh(new THREE.BoxGeometry(size,size*.8,size*.12),ribbonMaterial,0,size*.39,0,g);
  const bow=mesh(new THREE.TorusGeometry(size*.14,.035,6,14),ribbonMaterial,0,size*.84,0,g);bow.rotation.x=Math.PI/2;
 }
 pickables.push({type:"tree",object:tree});
 treeState={group:tree,shake:0,kind:"christmas"};
}
function createFestivalLantern(color,accent,scale=1){
 const g=new THREE.Group();g.scale.setScalar(scale);
 const shellMat=new THREE.MeshStandardMaterial({color,roughness:.38,metalness:.08,emissive:color,emissiveIntensity:.42});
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
 const halo=glowSprite(color,1.9,.4);g.add(halo);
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
  const x=-7+i*2.3,h=rand(1.2,3);
  mesh(new THREE.BoxGeometry(1.5,h,1.2),material(0x39252c),x,-1.45+h/2,-8.2);
  for(let k=0;k<3;k++)mesh(new THREE.PlaneGeometry(.11,.16),new THREE.MeshBasicMaterial({color:0xffd58a,toneMapped:false}),x-.42+k*.42,-1.1+h*.45,-7.58);
 }
 for(let i=0;i<7;i++){
  const x=-6+i*2,y=5.1+(i%2)*.35;
  const lantern=new THREE.Group();lantern.position.set(x,y-.75,-2.4);root.add(lantern);
  const body=mesh(new THREE.SphereGeometry(.3,16,12),new THREE.MeshStandardMaterial({color:i%2?0xf1bd64:0xc9483c,roughness:.38,emissive:i%2?0x6d3f12:0x651712,emissiveIntensity:1.15}),0,0,0,lantern);body.scale.set(.78,1.12,.78);
  mesh(new THREE.CylinderGeometry(.15,.15,.075,10),gold,0,.34,0,lantern);
  mesh(new THREE.CylinderGeometry(.012,.012,.35,5),gold,0,-1.05,0,lantern);
  const halo=glowSprite(0xffc87a,1.7,.35);lantern.add(halo);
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
  group.add(createFestivalLantern(i%2?0xf5c77b:0xe47b55,0xd8b47a,.82));
  targets.push({obj:group,phase:i*.55,amp:.2});
  // Soft vertical glow on the water instead of hard reflection cards.
  const reflection=glowSprite(i%2?0xeab86c:0xd76c4a,1,.22);reflection.position.set(x,-1.05,z+1.7);reflection.scale.set(.55,1.9,1);root.add(reflection);
 }
 for(let i=0;i<5;i++){
  const group=new THREE.Group();group.position.set(mobile?1.2+i*.9:-4.5+i*3.7,4.7+(i%2)*.35,-5.5);group.scale.setScalar(mobile?.78:1);root.add(group);
  group.add(createFestivalLantern(0xd74f42,0xe7bd7b,.68));
  targets.push({obj:group,phase:i*.9,amp:.1});
 }
 // Floating river lanterns drifting with the current.
 for(let i=0;i<8;i++){
  const g=new THREE.Group();g.position.set(-11+i*3.1,-1.14,rand(-3.4,.4));root.add(g);
  const lotus=mesh(new THREE.SphereGeometry(.12,12,8),new THREE.MeshBasicMaterial({color:0xffd58a,toneMapped:false}),0,.02,0,g);lotus.scale.set(1.5,.55,1);
  g.add(glowSprite(0xffb45e,1.05,.6));
  driftTargets.push({obj:g,speed:.22+i*.02,axis:"x",range:13,wrap:true,phase:i*.7});
 }
}
function addMoon(t){
 const mobile=innerWidth<700,moonX=mobile?1.35:4,moonY=mobile?3.75:4,moonScale=mobile?.78:1;
 const moon=mesh(new THREE.SphereGeometry(2.1,48,32),new THREE.MeshStandardMaterial({color:0xf6e4bb,roughness:1,emissive:0xf3d59a,emissiveIntensity:.62}),moonX,moonY,-4);moon.scale.setScalar(moonScale);
 const bloom=glowSprite(0xffe1a8,mobile?8:10,.42);bloom.position.set(moonX,moonY,-4.8);root.add(bloom);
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
 const head=mesh(new THREE.SphereGeometry(.48,18,14),material(t.leaf2,.35),-3.55,.28,0,boat);head.scale.set(1.1,.82,1.2);
 const muzzle=mesh(new THREE.SphereGeometry(.3,14,10),material(0xb46a43,.4),-3.92,.12,0,boat);muzzle.scale.set(1.2,.68,.88);
 const horn1=mesh(new THREE.ConeGeometry(.12,.55,8),material(0xe0bd79),-3.72,.68,-.26,boat);horn1.rotation.z=-.55;
 const horn2=mesh(new THREE.ConeGeometry(.12,.55,8),material(0xe0bd79),-3.72,.68,.26,boat);horn2.rotation.z=-.55;
 const eyeMat=new THREE.MeshBasicMaterial({color:0xffe4a8});mesh(new THREE.SphereGeometry(.055,8,8),eyeMat,-3.75,.38,-.39,boat);mesh(new THREE.SphereGeometry(.055,8,8),eyeMat,-3.75,.38,.39,boat);
 const bowGlow=glowSprite(0xffc27a,1.4,.5);bowGlow.position.set(-3.4,.55,0);boat.add(bowGlow);
 const waveGeo=new THREE.PlaneGeometry(42,19,64,28),position=waveGeo.attributes.position,base=new Float32Array(position.array);
 position.setUsage(THREE.DynamicDrawUsage);
 const waterMat=new THREE.MeshStandardMaterial({color:0x1f4d58,roughness:.18,metalness:.42,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false});
 const water=new THREE.Mesh(waveGeo,waterMat);water.rotation.x=-Math.PI/2;water.position.set(0,-.9,-1);root.add(water);
 const wire=new THREE.Mesh(waveGeo,new THREE.MeshBasicMaterial({color:0x8fd4cf,wireframe:true,transparent:true,opacity:.1,depthWrite:false}));wire.rotation.x=-Math.PI/2;wire.position.copy(water.position);root.add(wire);
 mesh(new THREE.PlaneGeometry(15,1.8),new THREE.MeshBasicMaterial({color:0x7dbfc0,transparent:true,opacity:.1,side:THREE.DoubleSide}),0,-.86,-1.1).rotation.x=-Math.PI/2;
 waterSystem={geometry:waveGeo,base,boat,baseX,bounce:0};
 driftTargets.push({obj:boat,speed:.18,axis:"rotationZ",range:.035,phase:.2});
}
function addGears(t){
 const mobile=innerWidth<700;
 gearsState={boost:0};
 const cx=mobile?0:1.6;
 for(let i=0;i<5;i++){
  const g=new THREE.Group();g.position.set(cx+(i-2)*(mobile?1.3:2.15),1.35+(i%2)*1.25,-2);root.add(g);
  spinTargets.push({obj:g,speed:(i%2?-1:1)*(.22+i*.035)});
  mesh(new THREE.TorusGeometry(.8+i*.08,.13,10,36),material(i%2?t.leaf:t.leaf2,.28,.82),0,0,0,g);
  mesh(new THREE.CylinderGeometry(.22,.22,.26,18),material(t.accent,.3,.75),0,0,0.05,g).rotation.x=Math.PI/2;
  for(let k=0;k<4;k++){
   const spoke=mesh(new THREE.BoxGeometry(.16,1.3,.12),material(t.accent,.36,.68,{emissive:t.accent,emissiveIntensity:.08}),0,0,.02,g);spoke.rotation.z=k*Math.PI/2;
  }
  for(let k=0;k<12;k++){
   const tooth=mesh(new THREE.BoxGeometry(.3,.32,.22),material(t.accent,.34,.66,{emissive:t.accent,emissiveIntensity:.14}),Math.cos(k*Math.PI/6)*(.93+i*.08),Math.sin(k*Math.PI/6)*(.93+i*.08),0,g);
   tooth.rotation.z=k*Math.PI/6;
  }
  targets.push({obj:g,phase:i*.5,amp:.5});
 }
 const glow=glowSprite(t.leaf2,8,.14);glow.position.set(cx,1.8,-3);root.add(glow);
}
function addFlag(t){
 const mobile=innerWidth<700;
 const fg=new THREE.Group();fg.position.set(mobile?.6:1.6,0,-1.2);root.add(fg);
 mesh(new THREE.CylinderGeometry(.045,.06,7,8),material(0xb5a18a),-2,2,0,fg);
 const flagGeo=new THREE.PlaneGeometry(3.8,2.3,32,18),position=flagGeo.attributes.position,base=new Float32Array(position.array);
 position.setUsage(THREE.DynamicDrawUsage);
 mesh(flagGeo,new THREE.MeshStandardMaterial({color:t.leaf,side:THREE.DoubleSide,roughness:.72,metalness:.06,emissive:0x3a0d0b,emissiveIntensity:.25}),0,4.2,0,fg);
 const starMaterial=new THREE.MeshStandardMaterial({color:0xffd34f,emissive:0xc17a16,emissiveIntensity:1.05,roughness:.38,metalness:.1,side:THREE.DoubleSide});
 const makeStar=(outer)=>{
  const shape=new THREE.Shape();
  for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?outer*.43:outer,x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);}
  shape.closePath();return new THREE.ShapeGeometry(shape);
 };
 const stars=[];
 const starPositions=[[-1.0,.42,.24],[-.46,.7,.13],[-.2,.48,.13],[-.2,.16,.13],[-.49,-.08,.13]];
 for(let i=0;i<starPositions.length;i++){const [x,y,r]=starPositions[i],geometry=makeStar(r),obj=mesh(geometry,starMaterial,x,4.2+y,.08,fg);if(i>0)obj.rotation.z=Math.atan2(.42-y,-1.0-x)+Math.PI/2;stars.push({obj,x,y});}
 flagSystem={geometry:flagGeo,base,stars};
 // City silhouette and lantern lights below the flag.
 const skyDummy=new THREE.Object3D(),skyCount=34,sky=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x1a141d,roughness:.95}),skyCount);
 for(let i=0;i<skyCount;i++){const h=rand(.6,2.6),w=rand(.8,1.5),x=rand(-16,16);skyDummy.position.set(x,-1.45+h/2,rand(-9.5,-7.4));skyDummy.scale.set(w,h,1.1);skyDummy.updateMatrix();sky.setMatrixAt(i,skyDummy.matrix);}
 sky.instanceMatrix.needsUpdate=true;root.add(sky);
 for(let i=0;i<10;i++){const g=glowSprite(0xffc27a,rand(1,1.9),.16);g.position.set(rand(-12,12),rand(-1.2,.3),-7);root.add(g);}
}

/* ------------------------------------------------------------------ *
 * Works constellation: seven clickable project stars.
 * ------------------------------------------------------------------ */
function createEmblem(kind,color){
 const g=new THREE.Group();
 const mat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.72,roughness:.3,metalness:.55});
 const trim=material(0xf2ede2,.34,.68);
 let core;
 if(kind==="gear"){
  core=mesh(new THREE.TorusGeometry(.4,.13,10,30),mat,0,0,0,g);
  for(let k=0;k<8;k++){const tooth=mesh(new THREE.BoxGeometry(.16,.2,.16),mat,Math.cos(k*Math.PI/4)*.52,Math.sin(k*Math.PI/4)*.52,0,g);tooth.rotation.z=k*Math.PI/4;}
  mesh(new THREE.CylinderGeometry(.14,.14,.24,16),trim,0,0,0,g).rotation.x=Math.PI/2;
 }else if(kind==="lantern"){
  core=mesh(new THREE.SphereGeometry(.4,18,14),mat,0,0,0,g);core.scale.set(1,1.24,1);
  mesh(new THREE.TorusGeometry(.3,.035,8,26),trim,0,.47,0,g);
  mesh(new THREE.TorusGeometry(.3,.035,8,26),trim,0,-.47,0,g);
  mesh(new THREE.CylinderGeometry(.02,.02,.34,6),trim,0,-.72,0,g);
 }else if(kind==="station"){
  core=mesh(new THREE.OctahedronGeometry(.5,0),mat,0,0,0,g);
  const ring=mesh(new THREE.TorusGeometry(.74,.03,8,48),trim,0,0,0,g);ring.rotation.x=Math.PI/2.2;
  mesh(new THREE.SphereGeometry(.16,12,10),trim,0,0,0,g);
 }else if(kind==="scroll"){
  core=mesh(new THREE.BoxGeometry(.6,.74,.14),mat,0,0,0,g);
  for(const y of [-.4,.4]){const roll=mesh(new THREE.CylinderGeometry(.1,.1,.7,12),trim,0,y,0,g);roll.rotation.z=Math.PI/2;}
 }else if(kind==="prism"){
  core=mesh(new THREE.CylinderGeometry(.36,.36,.8,5),mat,0,0,0,g);
  mesh(new THREE.ConeGeometry(.36,.34,5),mat,0,.57,0,g);
  mesh(new THREE.ConeGeometry(.36,.34,5),mat,0,-.57,0,g).rotation.x=Math.PI;
 }else if(kind==="cube"){
  core=mesh(new THREE.BoxGeometry(.6,.6,.6),mat,0,0,0,g);core.rotation.set(Math.PI/4,Math.PI/4,0);
  mesh(new THREE.BoxGeometry(.22,.22,.22),trim,0,0,0,g);
 }else{
  core=mesh(new THREE.ConeGeometry(.34,1.05,4),mat,0,0,0,g);
  const second=mesh(new THREE.ConeGeometry(.34,.72,4),mat,0,-.12,0,g);second.rotation.z=Math.PI/2;
 }
 g.userData.core=core;
 return g;
}
function addWorks(t){
 const mobile=innerWidth<700;
 const center=new THREE.Vector3(mobile?0:4.2,mobile?.9:1.65,-1.5);
 const ringMat=new THREE.MeshBasicMaterial({color:t.leaf,transparent:true,opacity:.14,blending:THREE.AdditiveBlending,depthWrite:false});
 for(let i=0;i<3;i++){
  const ring=mesh(new THREE.TorusGeometry(mobile?2.25+i*.5:3.05+i*.6,.012,6,96),ringMat,center.x,center.y,center.z,root);
  ring.rotation.x=Math.PI/2.1+i*.16;ring.rotation.y=i*.5;
 }
 worksCore=mesh(new THREE.IcosahedronGeometry(.26,1),new THREE.MeshStandardMaterial({color:0xffffff,emissive:t.accent,emissiveIntensity:1.3,roughness:.2,metalness:.4}),center.x,center.y,center.z,root);
 const coreHalo=glowSprite(t.accent,2.7,.7);coreHalo.position.copy(center);root.add(coreHalo);
 const count=WORKS.length;
 WORKS.forEach((w,i)=>{
  const a=(i/count)*Math.PI*2+.5;
  const rx=mobile?1.95:3.05,ry=mobile?1.05:1.55,rz=mobile?.7:1.15;
  const base=new THREE.Vector3(center.x+Math.cos(a)*rx,center.y+Math.sin(a)*ry,center.z+Math.sin(a)*rz);
  const node=new THREE.Group();node.position.copy(base);root.add(node);
  const glow=glowSprite(w.accent,mobile?1.05:1.45,.5);node.add(glow);
  const emblem=createEmblem(w.emblem,w.accent);emblem.scale.setScalar(mobile?.56:.7);node.add(emblem);
  const main=emblem.userData.core;
  // Generous invisible hit sphere: forgiving hover/click target without extra draw calls.
  const hit=new THREE.Mesh(new THREE.SphereGeometry(mobile?.95:1.05,12,10),new THREE.MeshBasicMaterial({visible:false}));
  hit.userData.workId=w.id;node.add(hit);
  const ring=mesh(new THREE.TorusGeometry(mobile?.54:.72,.014,8,64),new THREE.MeshBasicMaterial({color:w.accent,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}),0,0,0,node);
  ring.rotation.x=Math.PI/2+(i%2?.32:-.32);
  const lineGeo=new THREE.BufferGeometry().setFromPoints([center.clone(),base.clone()]);
  root.add(new THREE.Line(lineGeo,new THREE.LineBasicMaterial({color:w.accent,transparent:true,opacity:.2,blending:THREE.AdditiveBlending,depthWrite:false})));
  workNodes.push({id:w.id,work:w,group:node,core:main,hit,glow,ring,base,phase:i*.9,hover:0});
  workPickables.push(hit);
 });
}

/* ------------------------------------------------------------------ *
 * DOM: theme copy, hints, works tooltip & project card.
 * ------------------------------------------------------------------ */
function updateCopy(t){
 $("eyebrow").textContent=t.eyebrow;
 $("headline").innerHTML=t.title[0]+"<br><em>"+t.title[1]+"</em>";
 $("description").textContent=t.description;
 const c=t.countdown?nextCountdown(t.countdown):null;
 $("countdown").hidden=!c;
 if(c){$("count-label").textContent=c.label;$("count-value").textContent=String(c.days).padStart(3,"0")+" DAYS";}
 const worksButton=$("works-button");if(worksButton)worksButton.setAttribute("aria-pressed",String(active==="works"));
 const hint=$("hint");
 if(hint&&t.hint){
  hint.textContent=innerWidth<700?t.hint.replace("SCROLL TO ZOOM","PINCH TO ZOOM"):t.hint;
  hint.classList.add("show");clearTimeout(updateCopy.timer);updateCopy.timer=setTimeout(()=>hint.classList.remove("show"),5600);
 }
}
function buildDock(){
 const list=$("theme-list");
 for(const id of WORLD_ORDER){
  const b=document.createElement("button");b.type="button";b.className="theme-button";b.dataset.theme=id;b.textContent=THEMES[id].label;b.setAttribute("aria-pressed","false");
  b.addEventListener("click",()=>{auto=false;$("auto-theme").setAttribute("aria-pressed","false");setScene(id);});
  list.append(b);
 }
 $("auto-theme").addEventListener("click",()=>{auto=true;$("auto-theme").setAttribute("aria-pressed","true");setScene(selectTheme(new Date()));});
 const worksButton=$("works-button");
 if(worksButton)worksButton.addEventListener("click",()=>{auto=false;$("auto-theme").setAttribute("aria-pressed","false");setScene(active==="works"?selectTheme(new Date()):"works");});
}
function openWorkCard(id){
 const work=WORKS.find(w=>w.id===id);if(!work)return;
 const index=WORKS.indexOf(work);
 $("work-card-kicker").textContent=work.tags;
 $("work-card-title").textContent=work.name;
 $("work-card-tagline").textContent=work.tagline;
 $("work-card-summary").textContent=work.summary;
 const stats=$("work-card-stats");stats.replaceChildren();
 for(const chip of work.chips){const li=document.createElement("li");li.textContent=chip;stats.append(li);}
 const links=$("work-card-links");links.replaceChildren();
 const addLink=(href,label,primary)=>{const a=document.createElement("a");a.href=href;a.textContent=label;a.target="_blank";a.rel="noopener noreferrer";if(primary)a.className="primary-link";links.append(a);};
 addLink(work.siteUrl,"在线体验",true);
 addLink(work.githubUrl,"源代码",false);
 addLink(work.githubUrl+"/issues","反馈与讨论",false);
 const indexEl=$("work-card-index");if(indexEl)indexEl.textContent=(index+1)+" / "+WORKS.length;
 const backdrop=$("work-card-backdrop");backdrop.hidden=false;
 document.body.dataset.activeWork=id;
 requestAnimationFrame(()=>backdrop.classList.add("open"));
 $("work-card-close").focus();
 audio.cardOpen();
}
function navigateWork(step){
 const current=document.body.dataset.activeWork||WORKS[0].id;
 const index=WORKS.findIndex(w=>w.id===current);
 const next=WORKS[(index+step+WORKS.length)%WORKS.length];
 openWorkCard(next.id);
}
function closeWorkCard(){
 const backdrop=$("work-card-backdrop");if(!backdrop||backdrop.hidden)return;
 backdrop.classList.remove("open");backdrop.hidden=true;
 delete document.body.dataset.activeWork;
 audio.cardClose();
}
function setTooltip(work){
 const tip=$("work-tip");if(!tip)return;
 if(!work){tip.hidden=true;return;}
 tip.textContent=work.name+" · "+work.tagline;
 tip.hidden=false;
 const x=clamp(cursor.x+18,12,innerWidth-260),y=clamp(cursor.y+16,12,innerHeight-60);
 tip.style.transform="translate("+x+"px,"+y+"px)";
}

/* ------------------------------------------------------------------ *
 * Interaction: orbit (drag), zoom (wheel/pinch), click-to-poke, hover.
 * ------------------------------------------------------------------ */
function ndcFrom(clientX,clientY){return new THREE.Vector2((clientX/innerWidth)*2-1,-(clientY/innerHeight)*2+1);}
function rayFromEvent(clientX,clientY){raycaster.setFromCamera(ndcFrom(clientX,clientY),camera);return raycaster;}
function setHover(id,work){
 if(hoveredWork!==id){hoveredWork=id;setTooltip(work||null);}
}
function updateHover(clientX,clientY){
 if(active!=="works"||orbit.dragging)return;
 raycaster.setFromCamera(ndcFrom(clientX,clientY),camera);
 const hits=raycaster.intersectObjects(workPickables,false);
 const hit=hits.find(h=>h.object.userData.workId);
 setHover(hit?hit.object.userData.workId:null,hit?WORKS.find(w=>w.id===hit.object.userData.workId):null);
}
function isFireworkWorld(){return active==="newyear"||active==="spring"||active==="national";}
function showCharge(x,y){
 const el=$("charge");if(!el)return;
 el.hidden=false;el.style.left=x+"px";el.style.top=y+"px";el.style.setProperty("--p","0");
 const label=el.querySelector("span");if(label)label.textContent="×1.0";
}
function hideCharge(){
 const el=$("charge");if(el)el.hidden=true;
 delete document.body.dataset.charge;
 audio.stopCharge();hold.active=false;
}
function updateChargeUi(){
 if(!hold.active)return;
 const level=clamp((performance.now()-hold.t0)/900,0,1),power=1+level*1.4;
 const el=$("charge");
 if(el&&!el.hidden){
  el.style.setProperty("--p",level.toFixed(3));
  const label=el.querySelector("span");if(label)label.textContent="×"+power.toFixed(1);
 }
 document.body.dataset.charge=power.toFixed(2);
 audio.updateCharge(level);
}
function poke(clientX,clientY,power=1){
 raycaster.setFromCamera(ndcFrom(clientX,clientY),camera);
 const ray=raycaster.ray;
 const point=new THREE.Vector3();
 const hasPoint=ray.intersectPlane(clickPlane,point);
 const hitPoint=hasPoint?point.clone():new THREE.Vector3(ndcFrom(clientX,clientY).x*8,ndcFrom(clientX,clientY).y*4+2,-1.5);
 if(active==="works"){
  const hits=raycaster.intersectObjects(workPickables,false);
  const hit=hits.find(h=>h.object.userData.workId);
  if(hit){openWorkCard(hit.object.userData.workId);return;}
 }
 bump("userPokes");
 const t=THEMES[active];
 // Everyone gets a stardust burst right where they clicked.
 spawnBurst(sparkFx.pool,[hitPoint.x,hitPoint.y,hitPoint.z],56);
 spawnFlash(hitPoint,t.accent,2.6);
 // Christmas gifts: a direct hit pops the box with a chime and a burst (checked before the tree shakes).
 if(active==="christmas"&&giftPickables.length){
  const giftHits=raycaster.intersectObjects(giftPickables,true);
  if(giftHits.length){
   let target=giftHits[0].object;while(target&&!giftPickables.includes(target))target=target.parent;
   popGift(target||giftPickables[0]);return;
  }
 }
 if(treeState){
  if(active==="maple"){
   const hits=raycaster.intersectObject(treeState.group,true);
   if(hits.length){shakeTree();return;}
   spawnLeafBurst(t,hitPoint,8);audio.leafShake();
  }else{shakeTree();}
 }
 if(fireworksSystem&&isFireworkWorld()){
  const toneIndex=userTone++%5;
  const count=Math.min(220,Math.round(96+power*62));
  spawnTintedBurst(hitPoint,count,toneIndex);
  if(power>=1.45)spawnTintedBurst(hitPoint.clone().setY(hitPoint.y+.18),72,(toneIndex+2)%5);
  spawnFlash(hitPoint,0xffe7a1,4.4+power*1.3);
  fireworksSystem.bursts+=1;document.body.dataset.fireworkBursts=String(fireworksSystem.bursts);
  document.body.dataset.burstPower=power.toFixed(2);
  audio.explosion(clamp(hitPoint.x/8,-.9,.9),{size:.82+power*.26,kind:toneIndex});
  bump("userBursts");
 }
 if(active==="lantern"||active==="dragonboat"||active==="midautumn"){
  spawnRipple(hitPoint,active==="midautumn"?0xffe6b0:0xbfe6e0);
  if(waterSystem&&active==="dragonboat")waterSystem.bounce=1;
 }
 if(active==="gears"&&gearsState){gearsState.boost=1;audio.gearClick();bump("gearBoosts");}
 if(active==="national")flagBoost=1;
}
function onPointerDown(e){
 const canvas=$("world");
 if(e.target!==canvas)return;
 audio.unlock();
 canvas.setPointerCapture&&canvas.setPointerCapture(e.pointerId);
 orbit.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(orbit.pointers.size===1){
  orbit.dragging=true;orbit.moved=0;orbit.vYaw=0;orbit.vPitch=0;
  // Press-and-hold in a fireworks world charges the next shell; releasing without dragging launches it.
  if(e.pointerType!=="mouse"||e.button===0){
   hold.t0=performance.now();
   if(isFireworkWorld()){hold.active=true;showCharge(e.clientX,e.clientY);audio.startCharge();}
  }
 }
 else if(orbit.pointers.size===2){const [a,b]=[...orbit.pointers.values()];orbit.pinchStart=Math.hypot(a.x-b.x,a.y-b.y);if(hold.active)hideCharge();}
}
function onPointerMove(e){
 cursor.x=e.clientX;cursor.y=e.clientY;cursor.seen=true;
 mouseTarget.x=clamp(e.clientX/innerWidth*2-1,-1,1);
 mouseTarget.y=clamp(1-e.clientY/innerHeight*2,-1,1);
 emitTrail(e.clientX,e.clientY);
 if(orbit.pointers.has(e.pointerId)){
  const prev=orbit.pointers.get(e.pointerId);orbit.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(orbit.pointers.size===1&&orbit.dragging){
   const dx=e.clientX-prev.x,dy=e.clientY-prev.y;
   orbit.moved+=Math.abs(dx)+Math.abs(dy);
   if(hold.active&&orbit.moved>9)hideCharge();
   orbit.tYaw=clamp(orbit.tYaw+dx*.0034,-.95,.95);
   orbit.tPitch=clamp(orbit.tPitch-dy*.0022,-.16,.16);
   orbit.vYaw=dx*.0034;orbit.vPitch=-dy*.0022;
  }else if(orbit.pointers.size===2){
   const [a,b]=[...orbit.pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);
   if(orbit.pinchStart>0)orbit.tDist=clamp(orbit.tDist-(d-orbit.pinchStart)*.035,orbit.baseDist*.6,orbit.baseDist*1.5);
   orbit.pinchStart=d;orbit.moved+=10;
  }
  return;
 }
 if(active==="works")updateHover(e.clientX,e.clientY);
}
function onPointerUp(e){
 if(!orbit.pointers.has(e.pointerId))return;
 orbit.pointers.delete(e.pointerId);
 if(orbit.pointers.size===0){
  const wasClick=orbit.moved<9;
  const charged=hold.active,power=charged?clamp(1+(performance.now()-hold.t0)/900,1,2.4):1;
  orbit.dragging=false;
  hideCharge();
  if(wasClick)poke(e.clientX,e.clientY,power);
 }
}
function resetOrbit(){
 orbit.tYaw=0;orbit.tPitch=0;orbit.yaw=0;orbit.pitch=0;orbit.vYaw=0;orbit.vPitch=0;
 orbit.dist=orbit.baseDist;orbit.tDist=orbit.baseDist;
 setHover(null,null);
}

/* ------------------------------------------------------------------ *
 * Scene lifecycle.
 * ------------------------------------------------------------------ */
function clearScene(){
 if(root){scene.remove(root);root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}
 if(fxLayer){scene.remove(fxLayer);fxLayer.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}
 if(fireworksTexture){fireworksTexture.dispose();fireworksTexture=null;}
 root=new THREE.Group();scene.add(root);fxLayer=new THREE.Group();scene.add(fxLayer);
 targets.length=0;driftTargets.length=0;spinTargets.length=0;fallingLeaves.length=0;pickables.length=0;workNodes.length=0;workPickables.length=0;ripples.length=0;flashes.length=0;
 particles=null;particleVel=null;sparkFx=null;fireworksSystem=null;trailFx=null;waterSystem=null;flagSystem=null;treeState=null;gearsState=null;worksCore=null;treeAnchor=null;leafBurst=null;starField=null;sky=null;
 hoveredWork=null;flagBoost=0;trailClock=0;giftPickables.length=0;giftPops.length=0;hideCharge();
 delete document.body.dataset.activeWork;delete document.body.dataset.burstPower;setTooltip(null);closeWorkCard();
}
function setScene(id){
 if(!THEMES[id])return;
 active=id;const t=THEMES[id];
 clearScene();
 resetOrbit();
 addLights(t);makeSky(t);addStars(t);makeGround(t);
 initSparkFx();initTrail();
 if(t.kind==="maple"){addMaple(t);addFallingMapleLeaves(t);}
 else if(t.kind==="fireworks")addFireworksTown(t);
 else if(t.kind==="christmas")addChristmas(t);
 else if(t.kind==="spring")addSpringScene(t);
 else if(t.kind==="lantern")addLanternFestival(t);
 else if(t.kind==="moon")addMoon(t);
 else if(t.kind==="boat")addBoat(t);
 else if(t.kind==="gears")addGears(t);
 else if(t.kind==="flag")addFlag(t);
 else if(t.kind==="works")addWorks(t);
 if(t.kind==="fireworks"||t.kind==="spring"||t.kind==="flag")initFireworks();
 makeParticles(t,t.kind==="christmas"?"snow":t.kind==="spring"?"petal":t.kind==="fireworks"?"fireworks":t.kind==="boat"?"spray":t.kind==="lantern"?"petal":"dust");
 updateCopy(t);
 document.body.dataset.theme=id;
 document.querySelectorAll(".theme-button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.theme===id)));
 $("scene-status").textContent="WEBGL SCENE · "+t.label+" · "+renderer.info.render.calls+" DRAWS";
 if(sceneBooted)audio.whoosh();else sceneBooted=true;
}
function baseDistForViewport(){return innerWidth<700?Math.hypot(3.35-2.15,18-(-1)):Math.hypot(3.05-.9,16.2-(-1));}

function animate(ms){
 if(paused){raf=0;return;}
 raf=requestAnimationFrame(animate);
 if(document.hidden)return;
 const now=performance.now();
 if(now-lastFrame<1000/45)return;
 const dt=Math.min(clock.getDelta(),.05),time=clock.elapsedTime;lastFrame=now;frameTick++;
 // Orbit easing + release inertia.
 orbit.yaw+=(orbit.tYaw-orbit.yaw)*Math.min(1,dt*9);
 orbit.pitch+=(orbit.tPitch-orbit.pitch)*Math.min(1,dt*9);
 orbit.dist+=(orbit.tDist-orbit.dist)*Math.min(1,dt*8);
 if(!orbit.dragging){
  if(Math.abs(orbit.vYaw)>.0004||Math.abs(orbit.vPitch)>.0004){
   orbit.tYaw=clamp(orbit.tYaw+orbit.vYaw,-.95,.95);orbit.tPitch=clamp(orbit.tPitch+orbit.vPitch,-.16,.16);
   const decay=Math.exp(-dt*5);orbit.vYaw*=decay;orbit.vPitch*=decay;
  }
 }
 root.rotation.y=orbit.yaw+(orbit.dragging?0:mouseTarget.x*.03);
 root.rotation.x=orbit.pitch+(orbit.dragging?0:mouseTarget.y*.016);
 // Camera: look point + dolly along the view axis + subtle parallax.
 const mobile=innerWidth<700,lookY=mobile?2.15:.9,lookZ=-1,baseY=mobile?3.35:3.05,baseZ=mobile?18:16.2;
 const k=orbit.dist/orbit.baseDist;
 camera.position.set(mouseTarget.x*.38,lookY+(baseY-lookY)*k+mouseTarget.y*.22,lookZ+(baseZ-lookZ)*k);
 camera.lookAt(0,lookY,lookZ);
 document.body.dataset.camYaw=orbit.yaw.toFixed(3);
 document.body.dataset.camPitch=orbit.pitch.toFixed(3);
 document.body.dataset.camDist=orbit.dist.toFixed(2);
 if(starField)starField.material.opacity=.5+Math.sin(time*1.1)*.12;
 for(const x of targets){x.obj.position.y+=Math.sin(time+x.phase)*x.amp*dt;if(x.obj.rotation)x.obj.rotation.y+=dt*.08;}
 if(particles){
  const a=particles.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   let y=a.getY(i)+particleVel[i*3+1]*dt,x=a.getX(i)+particleVel[i*3]*dt;
   const wrapTop=particleKind==="snow"||particleKind==="petal"?11:10;
   if(y>wrapTop)y=-2;if(y<-2)y=wrapTop;if(x>14)x=-14;if(x<-14)x=14;
   a.setXYZ(i,x,y,a.getZ(i)+particleVel[i*3+2]*dt);
  }
  a.needsUpdate=true;
 }
 if(fireworksSystem)updateFireworks(dt);
 updateSparkFx(dt,2.05);updateFxPools(dt);updateLeafBurst(dt);updateTrail(dt);updateGiftPops(dt);updateChargeUi();
 // Shake: decaying wobble on the tree (maple / christmas).
 if(treeState&&treeState.shake>0){
  treeState.shake=Math.max(0,treeState.shake-dt*1.9);
  treeState.group.rotation.z=Math.sin(time*32)*.045*treeState.shake;
  treeState.group.rotation.x=Math.cos(time*27)*.02*treeState.shake;
 }
 if(waterSystem){
  const attr=waterSystem.geometry.attributes.position,base=waterSystem.base;
  for(let i=0;i<attr.count;i++){const p=i*3,x=base[p],y=base[p+1];const wave=Math.sin(x*.42+time*1.45)*.115+Math.cos(y*.68-time*1.1)*.07+Math.sin((x+y)*.24-time*.7)*.045;attr.setZ(i,wave);}
  attr.needsUpdate=true;
  waterSystem.bounce=Math.max(0,waterSystem.bounce-dt*1.4);
  waterSystem.boat.position.x=waterSystem.baseX+Math.sin(time*.34)*.42;
  waterSystem.boat.position.y=-.14+Math.sin(time*1.4)*.055+Math.sin(time*16)*.09*waterSystem.bounce;
  document.body.dataset.waterTicks=String(Number(document.body.dataset.waterTicks||0)+1);
 }
 if(flagSystem){
  const attr=flagSystem.geometry.attributes.position,base=flagSystem.base;
  flagBoost=Math.max(0,flagBoost-dt*.8);
  const amp=1+flagBoost*.9+Math.sin(time*3)*.08*flagBoost;
  for(let i=0;i<attr.count;i++){const p=i*3,x=base[p],y=base[p+1],weight=Math.max(0,(x+1.9)/3.8);attr.setZ(i,Math.sin(time*2.1-x*1.55+y*.52)*.26*weight*amp+Math.sin(time*1.15-x*.65)*.09*weight);}
  attr.needsUpdate=true;flagSystem.geometry.computeVertexNormals();
  document.body.dataset.flagTicks=String(Number(document.body.dataset.flagTicks||0)+1);
  for(const star of flagSystem.stars){const weight=Math.max(0,(star.x+1.9)/3.8);star.obj.position.z=.06+Math.sin(time*2.1-star.x*1.55+star.y*.52)*.26*weight*amp;}
 }
 if(driftTargets.length)document.body.dataset.driftTicks=String(Number(document.body.dataset.driftTicks||0)+1);
 for(const spin of spinTargets){
  const boost=gearsState?1+gearsState.boost*2.6:1;
  spin.obj.rotation.z+=spin.speed*boost*dt;
 }
 if(gearsState)gearsState.boost=Math.max(0,gearsState.boost-dt*1.1);
 if(spinTargets.length)document.body.dataset.gearTicks=String(Number(document.body.dataset.gearTicks||0)+1);
 for(const leaf of fallingLeaves){
  const obj=leaf.obj;obj.position.y-=leaf.speed*dt;obj.position.x+=(Math.sin(time+leaf.phase)*leaf.drift+mouseTarget.x*.12)*dt;
  obj.rotation.z+=leaf.spin*dt;obj.rotation.x+=Math.sin(time+leaf.phase)*.08*dt;
  if(obj.position.y<-2.2){obj.position.y=5.8+Math.random()*2;obj.position.x=leaf.nextX();obj.position.z=1+Math.random()*3;}
 }
 if(fallingLeaves.length)document.body.dataset.mapleLeafTicks=String(Number(document.body.dataset.mapleLeafTicks||0)+1);
 for(const drift of driftTargets){
  const obj=drift.obj,phase=time+(drift.phase||0),axis=drift.axis||"x";
  if(axis==="rotationZ")obj.rotation.z=Math.sin(phase*drift.speed)*drift.range;
  else if(drift.wrap){obj.position.x+=drift.speed*dt;if(obj.position.x>drift.range)obj.position.x=-drift.range;}
  else obj.position[axis]=(drift.base??0)+Math.sin(phase*drift.speed)*drift.range;
 }
 if(worksCore){
  worksCore.rotation.y+=dt*.5;worksCore.rotation.x+=dt*.2;
  for(const node of workNodes){
   node.hover+=((hoveredWork===node.id?1:0)-node.hover)*Math.min(1,dt*9);
   node.group.position.y=node.base.y+Math.sin(time*.8+node.phase)*.12;
   node.group.rotation.y+=dt*.45;
   node.ring.rotation.z+=dt*.7;
   node.group.scale.setScalar(1+.17*node.hover);
   node.core.material.emissiveIntensity=.72+node.hover*1.15;
   node.glow.material.opacity=.5+node.hover*.35+Math.sin(time*2+node.phase)*.06;
  }
 }
 renderer.render(scene,camera);
 $("scene-status").textContent="WEBGL SCENE · "+THEMES[active].label+" · "+renderer.info.render.calls+" DRAWS";
 if(document.body.dataset.sceneReady!=="true")document.body.dataset.sceneReady="true";
 document.body.dataset.drawCalls=String(renderer.info.render.calls);
 const canvas=$("world");
 if(canvas)canvas.style.cursor=orbit.dragging?"grabbing":(hoveredWork?"pointer":"grab");
}
function resize(){
 if(!renderer)return;
 const w=innerWidth,h=innerHeight;
 renderer.setSize(w,h,false);
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,w<700?1.25:1.65));
 camera.aspect=w/h;camera.updateProjectionMatrix();
 const nextBase=baseDistForViewport(),ratio=orbit.tDist/orbit.baseDist;
 orbit.baseDist=nextBase;orbit.tDist=clamp(nextBase*ratio,nextBase*.6,nextBase*1.5);orbit.dist=orbit.tDist;
}
function exposeDebugApi(){
 window.__hm={
  project(id){
   let obj=null;
   if(id==="tree")obj=treeAnchor;
   else if(id==="gift")obj=giftPickables[0]?giftPickables[0].children[0]:null;
   else{const node=workNodes.find(n=>n.id===id);obj=node?node.hit:null;}
   if(!obj)return null;
   obj.getWorldPosition(tmpV2);tmpV2.project(camera);
   return {x:(tmpV2.x*.5+.5)*innerWidth,y:(-tmpV2.y*.5+.5)*innerHeight};
  },
  state(){return {theme:active,yaw:orbit.yaw,pitch:orbit.pitch,dist:orbit.dist,works:workNodes.map(n=>n.id),hovered:hoveredWork};},
  sound(){return audio.state();}
 };
}
function boot(){
 try{
  glowTexture=createGlowTexture();leafTexture=createLeafTexture();
  const canvas=$("world");
  renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>700,alpha:false,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));
  renderer.setSize(innerWidth,innerHeight);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,140);
  camera.position.set(0,3,15);clock=new THREE.Clock();
  orbit.baseDist=baseDistForViewport();orbit.dist=orbit.tDist=orbit.baseDist;
  buildDock();exposeDebugApi();
  const requested=new URLSearchParams(location.search).get("theme");
  if(ORDER.includes(requested)){auto=false;$("auto-theme").setAttribute("aria-pressed","false");setScene(requested);}
  else setScene(selectTheme(new Date()));
  if(!matchMedia("(prefers-reduced-motion: reduce)").matches)animate(0);
  else{$("motion-toggle").textContent="MOTION REDUCED";renderer.render(scene,camera);document.body.dataset.sceneReady="true";}
  addEventListener("resize",resize,{passive:true});
  addEventListener("pointerdown",()=>audio.unlock(),{capture:true,passive:true});
  addEventListener("pointerdown",onPointerDown);
  addEventListener("pointermove",onPointerMove,{passive:true});
  addEventListener("pointerup",onPointerUp);
  addEventListener("pointercancel",onPointerUp);
  canvas.addEventListener("wheel",e=>{e.preventDefault();orbit.tDist=clamp(orbit.tDist+e.deltaY*.014,orbit.baseDist*.6,orbit.baseDist*1.5);},{passive:false});
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  $("motion-toggle").addEventListener("click",()=>{
   paused=!paused;$("motion-toggle").textContent=paused?"RESUME MOTION":"PAUSE MOTION";$("motion-toggle").setAttribute("aria-pressed",String(paused));
   if(paused){cancelAnimationFrame(raf);raf=0;clock.stop();}else{clock.start();lastFrame=0;if(!raf)animate(0);}
  });
  addEventListener("keydown",e=>{
   if(e.key==="Escape"){closeWorkCard();return;}
   const backdrop=$("work-card-backdrop");
   if(backdrop&&!backdrop.hidden&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){navigateWork(e.key==="ArrowRight"?1:-1);return;}
   if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
    const i=ORDER.indexOf(active),next=ORDER[(i+(e.key==="ArrowRight"?1:ORDER.length-1))%ORDER.length];
    auto=false;$("auto-theme").setAttribute("aria-pressed","false");setScene(next);
   }
  });
  const soundButton=$("sound-toggle");
  if(soundButton){
   const syncSound=()=>{const s=audio.state();soundButton.setAttribute("aria-pressed",String(s.enabled));soundButton.textContent=s.enabled?"SOUND ON":"SOUND OFF";};
   syncSound();
   soundButton.addEventListener("click",()=>{audio.unlock();audio.toggle();syncSound();if(audio.state().enabled)audio.tick();});
  }
  const prevButton=$("work-card-prev"),nextButton=$("work-card-next");
  if(prevButton)prevButton.addEventListener("click",()=>navigateWork(-1));
  if(nextButton)nextButton.addEventListener("click",()=>navigateWork(1));
  $("work-card-close").addEventListener("click",closeWorkCard);
  $("work-card-backdrop").addEventListener("click",e=>{if(e.target===$("work-card-backdrop"))closeWorkCard();});
  setInterval(()=>{if(auto){const id=selectTheme(new Date());if(id!==active)setScene(id);else if(THEMES[id].countdown)updateCopy(THEMES[id]);}},60000);
  document.addEventListener("visibilitychange",()=>{
   if(document.hidden){cancelAnimationFrame(raf);raf=0;clock.stop();}
   else if(!paused&&!matchMedia("(prefers-reduced-motion: reduce)").matches){clock.start();lastFrame=0;animate(0);}
  });
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){$("motion-toggle").textContent="MOTION REDUCED";$("motion-toggle").disabled=true;}
 }catch(error){
  console.error("3D scene failed:",error);
  $("fallback").hidden=false;$("world").hidden=true;$("scene-status").textContent="REDUCED VISUAL MODE";
  document.body.dataset.sceneReady="fallback";
 }
}
boot();
