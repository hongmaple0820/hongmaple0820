import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const html=await readFile(new URL("../experience/index.html",import.meta.url),"utf8");
const js=await readFile(new URL("../experience/scene.js",import.meta.url),"utf8");
const css=await readFile(new URL("../experience/styles.css",import.meta.url),"utf8");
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
 assert.ok(js.includes("waterSystem=null;flagSystem=null;driftTargets=[];spinTargets=[];fallingLeaves=[]"));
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
 assert.match(js,/renderer\.render\(scene,camera\);\$\("scene-status"\)\.textContent/);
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
 assert.match(js,/canopy\.position\.set\(mobile\?3\.2:6\.5,0,-1\.2\)/);
 assert.match(js,/canopy\.scale\.setScalar\(mobile\?\.48:\.82\)/);
 assert.match(js,/count=mobile\?7:14/);
 assert.match(js,/obj\.position\.x=leaf\.nextX\(\)/);
});
test("Dragon Boat moves to the right and scales down on mobile",()=>{
 assert.match(js,/baseX=innerWidth<700\?2\.65:3\.05/);
 assert.match(js,/boat\.scale\.setScalar\(innerWidth<700\?\.55:1\.16\)/);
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
 assert.match(js,/reflection\.rotation\.x=-Math\.PI\/2/);
});
test("Mid-autumn moon scales down and moves inward on mobile",()=>{
 assert.match(js,/moonX=mobile\?1\.35:4/);
 assert.match(js,/moonScale=mobile\?\.78:1/);
 assert.match(js,/halo\.scale\.setScalar\(moonScale\)/);
});

test("Festival lanterns use shaped shells, metal rims and structural ribs",()=>{
 assert.match(js,/function createFestivalLantern/);
 assert.match(js,/new THREE\.LatheGeometry\(profile,24\)/);
 assert.match(js,/new THREE\.TorusGeometry\(\.27,\.035,8,24\)/);
 assert.match(js,/for\(let rib=0;rib<8;rib\+\+\)/);
 assert.match(js,/group\.add\(createFestivalLantern/);
});
