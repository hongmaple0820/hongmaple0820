import * as THREE from "three";
import { createSparkPool, spawnBurst, stepSparkPool, sparkFade } from "./fireworks-core.mjs";

const THEMES = {
  maple:{label:"MAPLE",eyebrow:"HONGMAPLE · SIGNATURE WORLD",title:["A world in","quiet motion."],description:"A living maple landscape. Light moves through the canopy; leaves drift through a quiet, open space.",bg:0x101923,fog:0x182a31,ground:0x17231f,leaf:0xc85e43,leaf2:0xe59a63,accent:0xe9b68a,kind:"maple"},
  newyear:{label:"NEW YEAR",eyebrow:"NEW YEAR · A NEW CHAPTER",title:["The next","chapter begins."],description:"A midnight horizon, layered fireworks and a live countdown to the year ahead.",bg:0x101a2c,fog:0x263d59,ground:0x101c29,leaf:0xf5b85c,leaf2:0xf4d48b,accent:0xffe8bd,kind:"fireworks",countdown:"year"},
  christmas:{label:"CHRISTMAS",eyebrow:"WINTER LIGHTS · DECEMBER",title:["A little","winter magic."],description:"A sculptural evergreen, warm lights and slow snow drifting through the winter air.",bg:0x101d27,fog:0x233a43,ground:0x172a31,leaf:0x467a65,leaf2:0xc85e43,accent:0xf5d59b,kind:"christmas"},
  spring:{label:"SPRING FESTIVAL",eyebrow:"LUNAR NEW YEAR · SPRING",title:["A season","of reunion."],description:"Lanterns rise above a distant city as light and celebration fill the night.",bg:0x29171c,fog:0x54252a,ground:0x281b20,leaf:0xd84d3e,leaf2:0xf0b75d,accent:0xffd58a,kind:"lantern",countdown:"spring"},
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
let scene,renderer,camera,root,clock,raf=0,paused=false,active="maple",auto=true,particles,particleVel,fireworksSystem=null,targets=[],pointer=new THREE.Vector2(),mouseTarget=new THREE.Vector2(),lastFrame=0;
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
function initFireworks(){
 const capacity=640,pool=createSparkPool(capacity);
 const sparkGeometry=new THREE.BufferGeometry(),sparkPositions=new Float32Array(capacity*3),sparkColors=new Float32Array(capacity*3);
 sparkGeometry.setAttribute("position",new THREE.BufferAttribute(sparkPositions,3));
 sparkGeometry.setAttribute("color",new THREE.BufferAttribute(sparkColors,3));
 const sparkPoints=new THREE.Points(sparkGeometry,new THREE.PointsMaterial({size:.105,vertexColors:true,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true}));sparkPoints.frustumCulled=false;root.add(sparkPoints);
 const rocketCount=5,trailSteps=9,rocketPositions=new Float32Array(rocketCount*3);
 const rocketGeometry=new THREE.BufferGeometry();rocketGeometry.setAttribute("position",new THREE.BufferAttribute(rocketPositions,3));
 const rocketPoints=new THREE.Points(rocketGeometry,new THREE.PointsMaterial({color:0xfff0c4,size:.16,transparent:true,opacity:1,depthWrite:false,blending:THREE.AdditiveBlending}));rocketPoints.frustumCulled=false;root.add(rocketPoints);
 const trailPositions=new Float32Array(rocketCount*trailSteps*3),trailColors=new Float32Array(rocketCount*trailSteps*3);
 const trailGeometry=new THREE.BufferGeometry();trailGeometry.setAttribute("position",new THREE.BufferAttribute(trailPositions,3));trailGeometry.setAttribute("color",new THREE.BufferAttribute(trailColors,3));
 const trailPoints=new THREE.Points(trailGeometry,new THREE.PointsMaterial({size:.07,vertexColors:true,transparent:true,opacity:.78,depthWrite:false,blending:THREE.AdditiveBlending}));trailPoints.frustumCulled=false;root.add(trailPoints);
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
function addMaple(t){const trunk=mesh(new THREE.CylinderGeometry(.16,.34,5,12),material(0x594034),0,1,0);trunk.rotation.z=-.12;for(let i=0;i<7;i++){const y=2.5+i*.42;const branch=mesh(new THREE.CylinderGeometry(.035,.1,2.3-i*.12,7),material(0x644534),Math.sin(i*2)*.7,y,0);branch.rotation.z=(i%2?-.9:.9)}for(let i=0;i<100;i++){const a=Math.random()*Math.PI*2,r=2+Math.random()*4,y=2+Math.random()*4;const leaf=mesh(new THREE.SphereGeometry(.16+Math.random()*.13,7,6),material(Math.random()>.45?t.leaf:t.leaf2,.6),Math.cos(a)*r,y,Math.sin(a)*r-1);leaf.scale.set(1.2,.55,.75);leaf.rotation.z=Math.random()*2;targets.push({obj:leaf,phase:Math.random()*6,amp:.08+Math.random()*.18})}}
function addChristmas(t){const trunk=mesh(new THREE.CylinderGeometry(.22,.35,2.8,10),material(0x70482f),0,-.1,0);for(let i=0;i<5;i++){const y=-.2+i*.68,r=2.7-i*.43;const cone=mesh(new THREE.ConeGeometry(r,2.2,9),material(i%2?0x285647:0x1d493f),0,y+i*.18,0);cone.rotation.y=i*.35}const gold=material(t.accent,.3,.45);for(let i=0;i<70;i++){const y=-.8+Math.random()*4.4,r=(2.4-(y+.8)*.42)*(.8+Math.random()*.18),a=Math.random()*Math.PI*2;const bulb=mesh(new THREE.SphereGeometry(.055,8,8),gold,Math.cos(a)*r,y,Math.sin(a)*r);targets.push({obj:bulb,phase:Math.random()*7,amp:.2})}const star=mesh(new THREE.OctahedronGeometry(.42),gold,0,2.9,0);targets.push({obj:star,phase:0,amp:.12})}
function addLanterns(t){for(let i=0;i<9;i++){const x=(i%3-1)*3.2+(Math.random()-.5),y=1.5+Math.floor(i/3)*1.7,z=-2-Math.floor(i/3)*2;const g=new THREE.Group();g.position.set(x,y,z);root.add(g);const body=mesh(new THREE.SphereGeometry(.52,18,14),material(i%2?t.leaf:t.leaf2,.35),0,0,0,g);body.scale.set(.78,1.1,.78);const cap=mesh(new THREE.CylinderGeometry(.23,.23,.12,12),material(0xd9b56f,.4,.3),0,.57,0,g);const tassel=mesh(new THREE.CylinderGeometry(.018,.018,.55,6),material(t.accent),0,-.78,0,g);targets.push({obj:g,phase:i*.7,amp:.13})}}
function addMoon(t){const moon=mesh(new THREE.SphereGeometry(2.1,48,32),new THREE.MeshStandardMaterial({color:0xf2dcb0,roughness:.95,emissive:0x6d5736,emissiveIntensity:.45}),4,4,-4);const halo=mesh(new THREE.SphereGeometry(2.8,32,24),new THREE.MeshBasicMaterial({color:t.accent,transparent:true,opacity:.09,side:THREE.BackSide}),4,4,-4);for(let i=0;i<22;i++){const s=mesh(new THREE.SphereGeometry(.025+Math.random()*.04,6,6),material(0xf3dfb8),Math.random()*22-11,Math.random()*9-1,-8-Math.random()*8)}}
function addBoat(t){const hull=mesh(new THREE.CapsuleGeometry(.55,5.6,6,16),material(0x8e4936,.4),0,-.35,0);hull.scale.set(.7,.45,1);hull.rotation.y=Math.PI/2;for(let i=0;i<8;i++){const o=mesh(new THREE.CylinderGeometry(.035,.035,2.4,6),material(0xb28b59),-3+i*.85,.45,0);o.rotation.z=Math.PI/2;const paddle=mesh(new THREE.BoxGeometry(.16,1.1,.1),material(0xc5a16c),-3+i*.85,.4,1);paddle.rotation.z=.5}const dragon=mesh(new THREE.SphereGeometry(.45,12,10),material(t.leaf2),0,.3,-3.2);dragon.scale.set(1.1,.8,1.3);const water=mesh(new THREE.PlaneGeometry(40,18,48,20),new THREE.MeshStandardMaterial({color:0x28515a,roughness:.24,metalness:.32,wireframe:true,transparent:true,opacity:.18}),0,-.9,-1);water.rotation.x=-Math.PI/2}
function addGears(t){for(let i=0;i<5;i++){const g=new THREE.Group();g.position.set((i-2)*2.4,1.4+(i%2)*1.3,-2);root.add(g);const tor=mesh(new THREE.TorusGeometry(.8+i*.08,.13,8,32),material(i%2?t.leaf:t.leaf2,.35,.72),0,0,0,g);for(let k=0;k<12;k++){const tooth=mesh(new THREE.BoxGeometry(.22,.28,.2),material(t.accent,.3,.7),Math.cos(k*Math.PI/6)*(.88+i*.08),Math.sin(k*Math.PI/6)*(.88+i*.08),0,g);tooth.rotation.z=k*Math.PI/6}targets.push({obj:g,phase:i*.5,amp:.5})}}
function addFlag(t){const pole=mesh(new THREE.CylinderGeometry(.045,.06,7,8),material(0xb5a18a),-2,2,0);const flag=mesh(new THREE.PlaneGeometry(3.8,2.3,24,12),new THREE.MeshStandardMaterial({color:t.leaf,side:THREE.DoubleSide,roughness:.75}),0,4.2,0);flag.position.x=0;flag.geometry.attributes.position.needsUpdate=true;const star=mesh(new THREE.SphereGeometry(.28,12,12),material(t.accent),-.9,4.5,.08)}
function clearScene(){if(root){scene.remove(root);root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}})}root=new THREE.Group();scene.add(root);targets=[];particles=null;particleVel=null;fireworksSystem=null}
function setScene(id){if(!THEMES[id])return;active=id;const t=THEMES[id];clearScene();addLights(t);makeGround(t);if(t.kind==="maple")addMaple(t);if(t.kind==="christmas")addChristmas(t);if(t.kind==="lantern")addLanterns(t);if(t.kind==="moon")addMoon(t);if(t.kind==="boat")addBoat(t);if(t.kind==="gears")addGears(t);if(t.kind==="flag")addFlag(t);if(t.kind==="fireworks"){addFireworksTown(t);initFireworks();}makeParticles(t,t.kind==="christmas"?"snow":t.kind==="boat"?"water":t.kind==="fireworks"?"fireworks":"dust");updateCopy(t);document.body.dataset.theme=id;document.querySelectorAll(".theme-button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.theme===id)));$("scene-status").textContent="WEBGL SCENE · "+t.label+" · "+renderer.info.render.calls+" DRAWS"}
function updateCopy(t){$("eyebrow").textContent=t.eyebrow;$("headline").innerHTML=t.title[0]+"<br><em>"+t.title[1]+"</em>";$("description").textContent=t.description;const c=t.countdown?nextCountdown(t.countdown):null;$("countdown").hidden=!c;if(c){$("count-label").textContent=c.label;$("count-value").textContent=String(c.days).padStart(3,"0")+" DAYS"}}
function buildDock(){const list=$("theme-list");for(const id of ORDER){const b=document.createElement("button");b.type="button";b.className="theme-button";b.dataset.theme=id;b.textContent=THEMES[id].label;b.setAttribute("aria-pressed","false");b.addEventListener("click",()=>{auto=false;$("auto-theme").setAttribute("aria-pressed","false");setScene(id)});list.append(b)}$("auto-theme").addEventListener("click",()=>{auto=true;$("auto-theme").setAttribute("aria-pressed","true");setScene(selectTheme(new Date()))})}
function animate(ms){if(paused){raf=0;return;}raf=requestAnimationFrame(animate);if(ms-lastFrame<30)return;lastFrame=ms;const dt=Math.min(clock.getDelta(),.05),time=clock.elapsedTime;root.rotation.y+=(mouseTarget.x*.12-root.rotation.y)*.025;root.rotation.x+=(mouseTarget.y*.05-root.rotation.x)*.025;for(const x of targets){x.obj.position.y+=Math.sin(time+x.phase)*x.amp*dt; if(x.obj.rotation)x.obj.rotation.y+=dt*.08}if(particles){const a=particles.geometry.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)+particleVel[i*3+1]*dt;let x=a.getX(i)+particleVel[i*3]*dt;if(y>10)y=-2;if(y< -2)y=10;if(x>14)x=-14;if(x< -14)x=14;a.setXYZ(i,x,y,a.getZ(i)+particleVel[i*3+2]*dt)}a.needsUpdate=true}if(fireworksSystem)updateFireworks(dt);camera.position.x+=(mouseTarget.x*.8-camera.position.x)*.02;camera.position.y+=(3+mouseTarget.y*.35-camera.position.y)*.02;camera.lookAt(0,.7,-1);renderer.render(scene,camera);if(document.body.dataset.sceneReady!=="true")document.body.dataset.sceneReady="true";document.body.dataset.drawCalls=String(renderer.info.render.calls);}
function resize(){if(!renderer)return;const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);renderer.setPixelRatio(Math.min(devicePixelRatio||1,w<700?1.25:1.65));camera.aspect=w/h;camera.updateProjectionMatrix()}
function boot(){try{const canvas=$("world");renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>700,alpha:false,powerPreference:"low-power"});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,100);camera.position.set(0,3,15);clock=new THREE.Clock();buildDock();const requested=new URLSearchParams(location.search).get("theme");setScene(ORDER.includes(requested)?requested:selectTheme(new Date()));if(!matchMedia("(prefers-reduced-motion: reduce)").matches)animate(0);else{$("motion-toggle").textContent="MOTION REDUCED";renderer.render(scene,camera);document.body.dataset.sceneReady="true"}addEventListener("resize",resize,{passive:true});addEventListener("pointermove",e=>{mouseTarget.x=clamp(e.clientX/innerWidth*2-1,-1,1);mouseTarget.y=clamp(1-e.clientY/innerHeight*2,-1,1)},{passive:true});$("motion-toggle").addEventListener("click",()=>{paused=!paused;$("motion-toggle").textContent=paused?"RESUME MOTION":"PAUSE MOTION";$("motion-toggle").setAttribute("aria-pressed",String(paused));if(paused){cancelAnimationFrame(raf);raf=0;clock.stop()}else{clock.start();lastFrame=0;if(!raf)animate(0)}});setInterval(()=>{if(auto){const id=selectTheme(new Date());if(id!==active)setScene(id);else if(THEMES[id].countdown)updateCopy(THEMES[id])}},60000);document.addEventListener("visibilitychange",()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;clock.stop()}else if(!paused&&!matchMedia("(prefers-reduced-motion: reduce)").matches){clock.start();lastFrame=0;animate(0)}});if(matchMedia("(prefers-reduced-motion: reduce)").matches){$("motion-toggle").textContent="MOTION REDUCED";$("motion-toggle").disabled=true}}catch(error){console.error("3D scene failed:",error);$("fallback").hidden=false;$("world").hidden=true;$("scene-status").textContent="REDUCED VISUAL MODE";document.body.dataset.sceneReady="fallback"}}
boot();
