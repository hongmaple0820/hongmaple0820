import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { WORKS } from "../experience/works-data.mjs";

const html=await readFile(new URL("../experience/index.html",import.meta.url),"utf8");
const js=await readFile(new URL("../experience/scene.js",import.meta.url),"utf8");
const css=await readFile(new URL("../experience/styles.css",import.meta.url),"utf8");
const readme=await readFile(new URL("../README.md",import.meta.url),"utf8");

test("experience ships a real Three.js module and accessible canvas",()=>{assert.match(html,/three\.module\.js/);assert.match(html,/<canvas id="world"/);assert.match(html,/aria-label=/);});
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
 assert.match(js,/function poke\(clientX,clientY\)/);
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
