import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import { WORKS } from "../experience/works-data.mjs";

const html=await readFile(new URL("../experience/index.html",import.meta.url),"utf8");
const js=await readFile(new URL("../experience/scene.js",import.meta.url),"utf8");
const css=await readFile(new URL("../experience/styles.css",import.meta.url),"utf8");
const readme=await readFile(new URL("../README.md",import.meta.url),"utf8");

test("experience ships a real Three.js module and accessible canvas",()=>{assert.match(html,/three\.module(\.min)?\.js/);assert.doesNotMatch(html,/jsdelivr|unpkg|cdnjs/);assert.match(html,/<canvas id="world"/);assert.match(html,/aria-label=/);const vendor=new URL("../experience/vendor/three.module.min.js",import.meta.url);assert.ok(existsSync(vendor),"vendored three.js exists");assert.ok(statSync(vendor).size>200000,"vendored three.js is a full build");});
test("all nine worlds have separate scene definitions",()=>{for(const key of ["maple","newyear","christmas","spring","lantern","mayday","dragonboat","midautumn","national"])assert.match(js,new RegExp(key+":\\{"));assert.match(js,/function setScene/);});
test("experience includes manual selection, auto mode and reduced-motion fallback",()=>{assert.match(js,/auto-theme/);assert.match(js,/prefers-reduced-motion/);assert.match(js,/fallback/);});
test("renderer has bounded pixel ratio and disposes scene resources",()=>{assert.match(js,/Math\.min\(devicePixelRatio\|\|1/);assert.match(js,/geometry\.dispose\(\)/);assert.match(js,/material\.dispose\(\)/);});
test("mobile layout and keyboard focus are styled",()=>{assert.match(css,/@media\(max-width:700px\)/);assert.match(css,/focus-visible/);});

test("themes can be selected by URL and expose rendered-scene readiness",()=>{
 assert.match(js,/new URLSearchParams\(location\.search\)/);
 assert.match(js,/document\.body\.dataset\.sceneReady/);
 assert.match(js,/document\.body\.dataset\.drawCalls/);
});
test("New Year uses a bounded rocket and burst system, not substitute lanterns",()=>{
 assert.match(js,/createSparkPool/);
 assert.match(js,/spawnBurst\(s\.pool/);
 assert.match(js,/function updateFireworks/);
 assert.match(js,/sparkPoints\.frustumCulled=false/);
 assert.doesNotMatch(js,/addLanterns\(\.\.\.t,leaf:0xf5b85c/);
});

test("hidden interface overlays are forcibly removed from layout",()=>{
 assert.match(css, /\[hidden\]\{display:none!important\}/);
});

test("New Year exposes a runtime counter for real rocket bursts",()=>{
 assert.match(js,/document\.body\.dataset\.fireworkBursts="0"/);
 assert.match(js,/s\.bursts\+=1/);
});

test("Spring Festival and Lantern Festival use separate world builders",()=>{
 assert.match(js,/kind:"spring",countdown:"spring"/);
 assert.match(js,/function addSpringScene/);
 assert.match(js,/function addLanternFestival/);
 assert.match(js,/t\.kind==="spring"/);
 assert.match(js,/t\.kind==="lantern"/);
});
test("Dragon boat water and national flag have real vertex animation",()=>{
 assert.match(js,/position\.setUsage\(THREE\.DynamicDrawUsage\)/);
 assert.match(js,/waterSystem\.geometry\.attributes\.position/);
 assert.match(js,/flagSystem\.geometry\.attributes\.position/);
 assert.match(js,/dataset\.waterTicks/);
 assert.match(js,/dataset\.flagTicks/);
});
test("Mid-autumn clouds drift and scene transitions clear dynamic state",()=>{
 assert.match(js,/driftTargets\.push/);
 assert.match(js,/dataset\.driftTicks/);
 assert.ok(js.includes("targets.length=0;driftTargets.length=0;spinTargets.length=0;fallingLeaves.length=0;pickables.length=0;workNodes.length=0;workPickables.length=0;ripples.length=0;flashes.length=0;"));
});

test("Maple signature world has falling leaves and May Day gears continuously spin",()=>{
 assert.match(js,/function addFallingMapleLeaves/);
 assert.match(js,/dataset\.mapleLeafTicks/);
 assert.match(js,/spinTargets\.push/);
 assert.match(js,/dataset\.gearTicks/);
});

test("Maple leaf sprites stay behind the hero copy and renderer footer updates after draw",()=>{
 assert.match(js,/new THREE\.ShapeGeometry\(shape,8\)/);
 assert.match(js,/-2\.2-Math\.random\(\)\*2\.8/);
 assert.match(js,/renderer\.render\(scene,camera\);\s*\$\("scene-status"\)\.textContent/);
});
test("Dragon boat has a horizontal elongated hull and visible dragon face details",()=>{
 assert.match(js,/hull\.scale\.set\(\.7,1\.1,\.85\)/);
 assert.match(js,/const muzzle=mesh/);
 assert.match(js,/const eyeMat=new THREE\.MeshBasicMaterial/);
});

test("firework sparks use a reusable radial alpha texture and additive GPU points",()=>{
 assert.match(js,/function createSparkTexture/);
 assert.match(js,/new THREE\.DataTexture\(data,size,size,THREE\.RGBAFormat\)/);
 assert.match(js,/map:fireworksTexture/);
 assert.match(js,/blending:THREE\.AdditiveBlending/);
 assert.match(js,/fireworksTexture\.dispose\(\)/);
});
test("National Day flag uses five-point gold stars",()=>{
 assert.match(js,/const makeStar=\(outer\)/);
 assert.match(js,/color:0xffd34f/);
 assert.match(js,/starPositions=\[\[-1\.0,\.42,\.24\]/);
});

test("New Year radial spark points remain bright at readable pixel size",()=>{
 assert.match(js,/size:\.36,map:fireworksTexture/);
 assert.match(js,/toneMapped:false/);
});
test("Dragon boat is composed to the right of hero copy on desktop and compact on mobile",()=>{
 assert.match(js,/baseX=innerWidth<700\?2\.65:3\.05/);
 assert.match(js,/boat\.scale\.setScalar\(innerWidth<700\?\.55:1\.16\)/);
 assert.match(js,/waterSystem\.baseX\+Math\.sin/);
});
test("National Day small stars rotate toward the large star",()=>{
 assert.match(js,/starPositions=\[\[-1\.0,\.42,\.24\]/);
 assert.match(js,/Math\.atan2\(\.42-y,-1\.0-x\)\+Math\.PI\/2/);
 assert.match(js,/color:0xffd34f/);
});

test("Maple canopy and falling leaves are composed for narrow screens",()=>{
 assert.match(js,/tree\.position\.set\(mobile\?2\.75:6\.25,0,-1\.2\)/);
 assert.match(js,/tree\.scale\.setScalar\(mobile\?\.58:\.9\)/);
 assert.match(js,/count=mobile\?7:14/);
 assert.match(js,/obj\.position\.x=leaf\.nextX\(\)/);
});

test("Christmas world uses a continuous garland and instanced warm lights",()=>{
 assert.match(js,/new THREE\.TubeGeometry\(garlandCurve,220/);
 assert.match(js,/new THREE\.InstancedMesh\(bulbGeometry,bulbMaterial,70\)/);
 assert.match(js,/bulbs\.setColorAt\(i,new THREE\.Color\(palette\[i%palette\.length\]\)\)/);
});
test("Christmas world includes grounded gift boxes with contrasting ribbons",()=>{
 assert.match(js,/giftColors=\[0x9c3e38,0xd3ad6b,0x315b50\]/);
 assert.match(js,/new THREE\.TorusGeometry\(size\*\.14,\.035,6,14\)/);
});

test("seasonal lantern scenes are composed to protect the mobile hero copy",()=>{
 assert.match(js,/mobile\?1\.7:2\.5/);
 assert.match(js,/mobile\?\.64:\.88/);
 assert.match(js,/mobile\?1\.05:-3\.2/);
 assert.match(js,/reflection=glowSprite/);
});
test("Mid-autumn moon scales down and moves inward on mobile",()=>{
 assert.match(js,/moonX=mobile\?1\.35:4/);
 assert.match(js,/moonScale=mobile\?\.78:1/);
 assert.match(js,/bloom\.position\.set\(moonX,moonY,-4\.8\)/);
});

test("Festival lanterns use shaped shells, metal rims and structural ribs",()=>{
 assert.match(js,/function createFestivalLantern/);
 assert.match(js,/new THREE\.LatheGeometry\(profile,24\)/);
 assert.match(js,/new THREE\.TorusGeometry\(\.27,\.035,8,24\)/);
 assert.match(js,/for\(let rib=0;rib<8;rib\+\+\)/);
 assert.match(js,/group\.add\(createFestivalLantern/);
});

/* ---- Interactive v2: orbit, zoom, click-to-poke, works constellation ---- */

test("the world can be orbited by dragging with inertia and zoomed by wheel or pinch",()=>{
 assert.match(js,/orbit\.tYaw=clamp\(orbit\.tYaw\+dx\*\.0034,-\.95,\.95\)/);
 assert.match(js,/orbit\.tPitch=clamp\(orbit\.tPitch-dy\*\.0022,-\.16,\.16\)/);
 assert.match(js,/setPointerCapture/);
 assert.match(js,/canvas\.addEventListener\("wheel"/);
 assert.match(js,/orbit\.vYaw\*=decay/);
 assert.match(js,/dataset\.camYaw/);
 assert.match(js,/dataset\.camDist/);
 assert.match(css,/#world\{touch-action:none;cursor:grab\}/);
});

test("clicking the scene pokes the world with immediate visible feedback",()=>{
 assert.match(js,/function poke\(clientX,clientY,power=1\)/);
 assert.match(js,/ray\.intersectPlane\(clickPlane,point\)/);
 assert.match(js,/bump\("userPokes"\)/);
 assert.match(js,/bump\("userBursts"\)/);
 assert.match(js,/bump\("leafBursts"\)/);
 assert.match(js,/function shakeTree/);
 assert.match(js,/function spawnRipple/);
 assert.match(js,/function updateHover/);
 assert.match(js,/const wasClick=orbit\.moved<9/);
});

test("cursor movement leaves an additive stardust trail",()=>{
 assert.match(js,/function emitTrail/);
 assert.match(js,/function updateTrail/);
 assert.match(js,/trailFx\.pos/);
 assert.match(js,/setPointerCapture|addEventListener\("pointermove",onPointerMove/);
});

test("the maple world uses an instanced five-lobed leaf canopy and a shakeable tree",()=>{
 assert.match(js,/function createLeafTexture/);
 assert.match(js,/new THREE\.InstancedMesh\(new THREE\.PlaneGeometry\(1,1\),leafMat,count\)/);
 assert.match(js,/leaves\.setColorAt\(i,tint\)/);
 assert.match(js,/function spawnLeafBurst/);
 assert.match(js,/treeState\.shake=Math\.max\(0,treeState\.shake-dt\*1\.9\)/);
});

test("atmosphere uses a gradient sky dome, stars, additive glow sprites and ACES tone mapping",()=>{
 assert.match(js,/function makeSky/);
 assert.match(js,/uniforms:\{uTop:/);
 assert.match(js,/function addStars/);
 assert.match(js,/function glowSprite/);
 assert.match(js,/toneMapped:false/);
 assert.match(js,/ACESFilmicToneMapping/);
});

test("New Year skyline is instanced and windows light up as glowing quads",()=>{
 assert.match(js,/const bodies=new THREE\.InstancedMesh\(new THREE\.BoxGeometry\(1,1,1\),bodyMat,buildings\)/);
 assert.match(js,/const winMesh=new THREE\.InstancedMesh\(new THREE\.PlaneGeometry\(\.13,\.17\),winMat,windows\.length\)/);
});

test("the works constellation makes every featured project a clickable star with a card",()=>{
 assert.match(js,/import \{ WORKS \} from "\.\/works-data\.mjs"/);
 assert.match(js,/function createEmblem/);
 assert.match(js,/function addWorks/);
 assert.match(js,/function openWorkCard/);
 assert.match(js,/function closeWorkCard/);
 assert.match(js,/document\.body\.dataset\.activeWork=id/);
 assert.match(js,/window\.__hm=/);
 assert.match(html,/id="works-button"/);
 assert.match(html,/id="work-card-backdrop"/);
 assert.match(html,/id="work-card"/);
 assert.match(css,/\.work-card-backdrop/);
 assert.match(css,/\.work-tip/);
 assert.match(css,/\.hint/);
});

test("works data mirrors the profile README and stays well formed",()=>{
 assert.equal(WORKS.length,7);
 const ids=new Set();
 for(const work of WORKS){
  assert.ok(work.id&&!ids.has(work.id));ids.add(work.id);
  assert.ok(work.name&&work.tagline&&work.summary&&work.chips.length===4);
  assert.match(work.siteUrl,/^https:\/\//);
  assert.match(work.githubUrl,/^https:\/\/github\.com\/hongmaple0820\//);
  assert.ok(readme.includes(work.siteUrl),"README is missing "+work.siteUrl);
  assert.ok(readme.includes(work.githubUrl),"README is missing "+work.githubUrl);
 }
});

/* ---- Interactive v3: procedural audio, charged fireworks, gift pops, card navigation ---- */

test("the soundscape is synthesized in WebAudio with a persisted mute toggle", async()=>{
 const audio=await readFile(new URL("../experience/audio.mjs",import.meta.url),"utf8");
 assert.match(audio,/export function createAudioEngine/);
 assert.match(audio,/createDynamicsCompressor/);
 assert.match(audio,/createStereoPanner/);
 assert.match(audio,/function explosion/);
 assert.match(audio,/function rocket/);
 assert.match(audio,/function leafShake/);
 assert.match(audio,/function snowShower/);
 assert.match(audio,/function ripple/);
 assert.match(audio,/function gearClick/);
 assert.match(audio,/function chime/);
 assert.match(audio,/function cardOpen/);
 assert.match(audio,/localStorage\.setItem/);
 assert.match(js,/import \{ createAudioEngine \} from "\.\/audio\.mjs"/);
 assert.match(html,/id="sound-toggle"/);
 assert.match(html,/id="charge"/);
 assert.match(css,/\.charge\{/);
 assert.match(js,/audio\.unlock\(\)/);
 assert.match(js,/audio\.toggle\(\)/);
 assert.match(js,/audio\.rocket\(/);
 assert.match(js,/audio\.explosion\(/);
 assert.match(js,/audio\.leafShake\(\)/);
 assert.match(js,/audio\.snowShower\(\)/);
 assert.match(js,/audio\.chime\(\)/);
 assert.match(js,/audio\.whoosh\(\)/);
 assert.match(js,/sound\(\)\{return audio\.state\(\);\}/);
});

test("holding the pointer in a fireworks world charges the shell for a bigger burst",()=>{
 assert.match(js,/if\(isFireworkWorld\(\)\)\{hold\.active=true;showCharge\(e\.clientX,e\.clientY\);audio\.startCharge\(\);\}/);
 assert.match(js,/const level=clamp\(\(performance\.now\(\)-hold\.t0\)\/900,0,1\),power=1\+level\*1\.4/);
 assert.match(js,/document\.body\.dataset\.charge=power\.toFixed\(2\)/);
 assert.match(js,/const charged=hold\.active,power=charged\?clamp\(1\+\(performance\.now\(\)-hold\.t0\)\/900,1,2\.4\):1/);
 assert.match(js,/if\(wasClick\)poke\(e\.clientX,e\.clientY,power\)/);
 assert.match(js,/document\.body\.dataset\.burstPower=power\.toFixed\(2\)/);
 assert.match(js,/if\(power>=1\.45\)spawnTintedBurst/);
 assert.match(css,/\.charge i\{/);
 assert.match(css,/conic-gradient/);
});

test("user fireworks cycle through tinted palettes and gifts pop when clicked",()=>{
 assert.match(js,/function spawnTintedBurst/);
 assert.match(js,/pool\.tone\[idx\]=/);
 assert.match(js,/const toneIndex=userTone\+\+%5/);
 assert.match(js,/giftPickables\.push\(g\)/);
 assert.match(js,/function popGift/);
 assert.match(js,/bump\("giftOpens"\)/);
 assert.match(js,/function updateGiftPops/);
 assert.match(js,/giftPickables\.length=0;giftPops\.length=0/);
});

test("the project card can be browsed with prev/next buttons and arrow keys",()=>{
 assert.match(js,/function navigateWork/);
 assert.match(js,/const next=WORKS\[\(index\+step\+WORKS\.length\)%WORKS\.length\]/);
 assert.match(js,/\$\("work-card-index"\);if\(indexEl\)indexEl\.textContent=\(index\+1\)\+" \/ "\+WORKS\.length/);
 assert.match(js,/if\(backdrop&&!backdrop\.hidden&&\(e\.key==="ArrowLeft"\|\|e\.key==="ArrowRight"\)\)\{navigateWork/);
 assert.match(html,/id="work-card-prev"/);
 assert.match(html,/id="work-card-next"/);
 assert.match(html,/id="work-card-index"/);
 assert.match(css,/\.work-card-nav/);
});

test("v4 is bilingual with Chinese as the default and a working language switch",()=>{
 assert.match(js,/const I18N=\{/);
 assert.match(js,/let lang="zh";/);
 assert.match(js,/function setLang\(/);
 assert.match(js,/localStorage\.setItem\("hm-experience-lang",lang\)/);
 assert.match(js,/params\.get\("lang"\)==="en"\|\|params\.get\("lang"\)==="zh"/);
 assert.match(js,/document\.documentElement\.lang=lang==="zh"\?"zh-CN":"en"/);
 assert.match(js,/document\.body\.classList\.toggle\("lang-zh",lang==="zh"\)/);
 assert.match(js,/const langButton=\$\("lang-toggle"\)/);
 assert.match(html,/id="lang-toggle"/);
 assert.match(html,/<html lang="zh-CN">/);
 assert.match(css,/body\.lang-zh \.hero-copy h1\{/);
 assert.match(css,/\.lang-button\{/);
 assert.ok(js.includes("一叶知秋"),"Chinese copy is the default headline");
 assert.ok(js.includes("DAYS TO THE NEW YEAR"),"English countdown copy is kept for the English mode");
 assert.ok(js.includes("距新年还有"),"Chinese countdown label exists");
 for(const w of WORKS){assert.ok(w.taglineZh&&w.taglineZh.length>2,w.id+" has Chinese tagline");assert.ok(w.summaryEn&&w.summaryEn.length>10,w.id+" has English summary");assert.equal(w.chips.length,4);assert.equal(w.chipsEn.length,4);assert.ok(typeof w.tagsEn==="string"&&w.tagsEn.length>=3,w.id+" has English tags");}
});

test("v4 upgrades the stage to a cinematic three-point lighting rig with volumetric beams",()=>{
 assert.match(js,/function addLights/);
 assert.match(js,/function addBeams/);
 assert.match(js,/function flashBurstLight/);
 assert.match(js,/function spawnShock/);
 assert.match(js,/function createBeamTexture/);
 assert.match(js,/function createRingTexture/);
 assert.match(js,/function createSheenTexture/);
 assert.match(js,/beamGroup\.children/);
 assert.match(js,/sheenMesh/);
 assert.match(js,/burstLights\.push/);
 assert.match(js,/toneMappingExposure=1\.14/);
 assert.match(js,/innerWidth<700\?1\.5:2/);
 assert.match(js,/spawnShock\(point,color,scale\*\.34\)/);
 assert.match(js,/wind\.x\*=Math\.exp\(-dt\*3\.4\)/);
 assert.match(js,/ringTexture=createRingTexture\(\);beamTexture=createBeamTexture\(\);sheenTexture=createSheenTexture\(\);/);
 assert.match(html,/id="scene-fade"/);
 assert.match(html,/class="boot" id="boot"/);
 assert.match(css,/\.boot\.done\{opacity:0\}/);
 assert.match(css,/\.scene-fade\.on\{/);
});
