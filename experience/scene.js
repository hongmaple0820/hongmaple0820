import * as THREE from "three";
import { createSparkPool, spawnBurst, stepSparkPool, sparkFade } from "./fireworks-core.mjs";
import { WORKS } from "./works-data.mjs";
import { createAudioEngine } from "./audio.mjs";
import { CONTINENTS, CITY_LIGHTS } from "./globe-data.mjs";
import { BRIEFING_CHAPTERS, ALL_CHAPTER_ID, chapterById, labelOf, subOf } from "./briefing-data.mjs";
import { createVoiceGuide } from "./voice.mjs";

/* ------------------------------------------------------------------ *
 * Themes: nine seasonal worlds plus the works constellation.
 * ------------------------------------------------------------------ */
const THEMES = {
 maple:{label:"枫季",labelEn:"MAPLE",eyebrow:"枫季 · 数字世界",eyebrowEn:"HONGMAPLE · SIGNATURE WORLD",title:["一叶知秋，","万象由此生长。"],titleEn:["A world in","quiet motion."],description:"一棵会呼吸的枫树，把季节、代码与光揉进同一片暮色。拖动旋转视角，点一点树冠——落叶会替你回答。",descriptionEn:"A living maple landscape. Drag to orbit, scroll to zoom, and click the tree to shake its leaves loose.",hint:"点枫树摇落枫叶 · 拖拽旋转 · 滚轮缩放",hintEn:"CLICK THE MAPLE TREE TO SHAKE ITS LEAVES · DRAG TO ORBIT · SCROLL TO ZOOM",bg:0x101923,fog:0x1c3038,ground:0x14201d,leaf:0xc85e43,leaf2:0xe59a63,accent:0xe9b68a,kind:"maple"},
 newyear:{label:"跨年",labelEn:"NEW YEAR",eyebrow:"跨年 · 新章将启",eyebrowEn:"NEW YEAR · A NEW CHAPTER",title:["下一章，","从今夜起笔。"],titleEn:["The next","chapter begins."],description:"午夜的天际线、层层绽放的烟花与倒计时。点击夜空放一朵自己的烟花，按住蓄力能放得更盛。",descriptionEn:"A midnight horizon, layered fireworks and a live countdown. Click the sky to launch your own burst — hold to charge it.",hint:"点夜空放烟花 · 按住蓄力 · 拖拽旋转 · 滚轮缩放",hintEn:"CLICK TO LAUNCH · HOLD TO CHARGE · DRAG TO ORBIT · SCROLL TO ZOOM",bg:0x101a2c,fog:0x263d59,ground:0x101c29,leaf:0xf5b85c,leaf2:0xf4d48b,accent:0xffe8bd,kind:"fireworks",countdown:"year"},
 christmas:{label:"圣诞",labelEn:"CHRISTMAS",eyebrow:"冬日灯火 · 十二月",eyebrowEn:"WINTER LIGHTS · DECEMBER",title:["一点雪，","一整个冬天的魔法。"],titleEn:["A little","winter magic."],description:"一棵挂满暖灯的圣诞树，和慢慢落下的雪。点树会下起雪暴，点树前的礼盒会有惊喜。",descriptionEn:"A sculptural evergreen, warm lights and slow snow. Click the tree for a snow shower, and pop the gifts in front of it.",hint:"点树下雪 · 点礼盒有惊喜 · 拖拽旋转",hintEn:"CLICK THE TREE FOR A SNOW SHOWER · POP THE GIFTS · DRAG TO ORBIT",bg:0x101d27,fog:0x233a43,ground:0x172a31,leaf:0x467a65,leaf2:0xc85e43,accent:0xf5d59b,kind:"christmas"},
 spring:{label:"春节",labelEn:"SPRING FESTIVAL",eyebrow:"农历新年 · 春",eyebrowEn:"LUNAR NEW YEAR · SPRING",title:["灯火起时，","人间正好团圆。"],titleEn:["A season","of reunion."],description:"红灯高挂、远城如昼，光与烟火把夜色填满。点击夜空放烟花，按住蓄力，把年味放得更盛。",descriptionEn:"Lanterns rise above a distant city as light and celebration fill the night. Click the sky for fireworks — hold to charge.",hint:"点夜空放烟花 · 按住蓄力 · 拖拽旋转",hintEn:"CLICK SKY FOR FIREWORKS · HOLD TO CHARGE · DRAG TO ORBIT",bg:0x29171c,fog:0x54252a,ground:0x281b20,leaf:0xd84d3e,leaf2:0xf0b75d,accent:0xffd58a,kind:"spring",countdown:"spring"},
 lantern:{label:"元宵",labelEn:"LANTERN",eyebrow:"元宵 · 灯火映月",eyebrowEn:"LANTERN FESTIVAL · GLOW",title:["万盏灯火，","照见人间的圆。"],titleEn:["Light finds","its way home."],description:"一河灯影、半空红灯与温柔的金色光晕。点一点水面，让涟漪把灯火揉碎。",descriptionEn:"A river of reflections, suspended lanterns and soft golden light. Click the water to send out ripples.",hint:"点水面漾开涟漪 · 拖拽旋转",hintEn:"CLICK THE WATER TO SEND RIPPLES · DRAG TO ORBIT",bg:0x171d31,fog:0x303750,ground:0x151d2b,leaf:0xe3a44e,leaf2:0xd95c45,accent:0xffd88e,kind:"lantern"},
 mayday:{label:"五一",labelEn:"MAY DAY",eyebrow:"五一 · 致敬每一份创造",eyebrowEn:"MAY DAY · MAKE SOMETHING",title:["每一颗齿轮，","都记得被认真转动过。"],titleEn:["Built by","many hands."],description:"结构、咬合与手艺的动静之美。点一下，让齿轮转得更快，看看光落在金属上的样子。",descriptionEn:"A kinetic study of craft, structure and the quiet beauty of things made well. Click to spin the gears.",hint:"点齿轮加速旋转 · 拖拽旋转",hintEn:"CLICK TO SPIN THE GEARS FASTER · DRAG TO ORBIT",bg:0x18232a,fog:0x31433e,ground:0x1b2a29,leaf:0xd77b4e,leaf2:0xe2b66e,accent:0xb9c7b2,kind:"gears"},
 dragonboat:{label:"端午",labelEn:"DRAGON BOAT",eyebrow:"端午 · 竞渡逐浪",eyebrowEn:"DRAGON BOAT · RIVER LIGHT",title:["鼓声一起，","千帆便争先。"],titleEn:["Move with","the current."],description:"龙舟在层叠的波光里起伏，尾部拖出细碎水纹。点水面漾开涟漪，点龙舟看它破浪一跃。",descriptionEn:"A dragon boat glides across layered water, leaving ripples in the evening light. Click the river to disturb it.",hint:"点水面起涟漪 · 点龙舟破浪 · 拖拽旋转",hintEn:"CLICK THE RIVER TO MAKE RIPPLES · CLICK THE BOAT · DRAG TO ORBIT",bg:0x10232b,fog:0x234b52,ground:0x102b32,leaf:0xd66c4d,leaf2:0xe9b36b,accent:0x9dd3ca,kind:"boat"},
 midautumn:{label:"中秋",labelEn:"MID-AUTUMN",eyebrow:"中秋 · 月满人间",eyebrowEn:"MID-AUTUMN · UNDER ONE MOON",title:["月到中秋，","格外明。"],titleEn:["Under the","same moon."],description:"一轮明月悬在远山之上，云从夜色里缓缓经过。点一点，让月光洒满水面。",descriptionEn:"A luminous moon above distant hills, with clouds moving across a quiet night. Click anywhere to scatter moonlight.",hint:"点画面洒落月光 · 拖拽旋转",hintEn:"CLICK TO SCATTER MOONLIGHT · DRAG TO ORBIT",bg:0x151c31,fog:0x303c58,ground:0x172033,leaf:0xe7bd78,leaf2:0xb4c4d8,accent:0xffe6b0,kind:"moon"},
 national:{label:"国庆",labelEn:"NATIONAL DAY",eyebrow:"国庆 · 山河远阔",eyebrowEn:"NATIONAL DAY · HORIZON",title:["山河远阔，","人间烟火生生不息。"],titleEn:["A wider","horizon."],description:"灯火之城、迎风舒展的旗帜，以及望向未来的辽阔视野。点夜空为此刻放一朵烟花。",descriptionEn:"A city of light, a rising flag and a long view toward the future. Click the sky to celebrate with fireworks — hold to charge.",hint:"点夜空放烟花 · 按住蓄力 · 拖拽旋转",hintEn:"CLICK TO LAUNCH · HOLD TO CHARGE · DRAG TO ORBIT",bg:0x211a25,fog:0x53323a,ground:0x241c27,leaf:0xc94c3f,leaf2:0xe6aa62,accent:0xf2d39c,kind:"flag"},
 globe:{label:"地球仪",labelEn:"GLOBE",eyebrow:"鸿枫星球 · 3D 地球仪",eyebrowEn:"HONGMAPLE PLANET · 3D GLOBE",title:["七座城市，","连成一片星光。"],titleEn:["Seven cities,","one shared sky."],description:"一颗可以亲手转动的地球。拖动旋转、滚轮拉近，七盏城市灯火落在真实经纬上——点亮它，就是一件作品的坐标。",descriptionEn:"A globe you can turn with your hands. Drag to spin, scroll to zoom, and open the seven city lights — each one marks where a project calls home.",hint:"拖拽转动地球 · 滚轮缩放 · 点亮城市看作品",hintEn:"DRAG TO SPIN THE GLOBE · SCROLL TO ZOOM · TAP A CITY LIGHT",bg:0x050a16,fog:0x0b1730,ground:0x050a16,leaf:0x6fb7ff,leaf2:0xf5b85c,accent:0xdfe9ff,kind:"globe"},
 works:{label:"作品星图",labelEn:"WORKS",eyebrow:"作品 · 星图",eyebrowEn:"WORKS · CONSTELLATION",title:["七个作品，","同一片星轨。"],titleEn:["Seven worlds,","one orbit."],description:"每一颗星都是一件真实上线的作品。悬停读它的名字，点击打开它的故事，拖动可以转动整片星图。",descriptionEn:"Every star is a shipped project. Hover to read its name, click to open its card, drag to orbit the constellation.",hint:"点星星打开作品 · 拖拽旋转 · 滚轮缩放",hintEn:"CLICK A STAR TO OPEN ITS PROJECT · DRAG TO ORBIT · SCROLL TO ZOOM",bg:0x0c1322,fog:0x1a2740,ground:0x0e1829,leaf:0x9fc4ff,leaf2:0xffc37a,accent:0xdfe9ff,kind:"works"}
};
const I18N={
 zh:{dock:"世界",auto:"自动",works:"✦ 作品",soundOn:"音效 开",soundOff:"音效 关",langSwitch:"EN",pause:"暂停动效",resume:"继续动效",reduced:"动效已减弱",hintFoot:"拖拽 · 滚轮 · 点击",cta:'探索鸿枫官网 <span>↗</span>',prev:"← 上一项",next:"下一项 →",liveDemo:"在线体验",source:"源代码",issues:"反馈与讨论",daysUnit:"天",countYear:"距新年还有",countLunar:"距农历新年还有",status:(label,calls)=>"3D 实时渲染 · "+label+" · "+calls+" 次绘制",title:"鸿枫 HongMaple · 四季 3D 交互世界",bootSub:"正在点亮 3D 世界…",bootFail:"3D 未能启动 · 可查看精简画面",fallback:"当前浏览器未能启动 3D 渲染器（WebGL），已切换到精简画面模式。",closeCard:"关闭作品卡片",prevAria:"上一个作品",nextAria:"下一个作品",motionAria:"暂停或继续动效",voice:"语音导览",voiceOnAir:"播报中",voicePaused:"已暂停",voiceTitle:"听鸿枫讲一讲",voiceKicker:"VOICE GUIDE · 语音导览",voiceReady:"准备就绪 · 选择章节或播放全部",voiceIntro:"2026 年度总结 · 2027 年展望 · 一起做过的项目",voicePlayAll:"▶ 播放全部",voicePause:"暂停播报",voiceResume:"继续播放",voiceStop:"停止",voiceNote:"由浏览器本地语音合成朗读 · 音色与语速随系统自动选择",voiceNoSupport:"当前浏览器不支持语音合成，请使用 Chrome、Edge 或 Safari 打开。",voiceError:"语音播报暂时受限，请检查系统是否安装了中文语音包。",voiceCount:(i,total)=>"第 "+i+" / "+total+" 段"},
 en:{dock:"WORLDS",auto:"AUTO",works:"✦ WORKS",soundOn:"SOUND ON",soundOff:"SOUND OFF",langSwitch:"中文",pause:"PAUSE MOTION",resume:"RESUME MOTION",reduced:"MOTION REDUCED",hintFoot:"DRAG · SCROLL · CLICK",cta:'EXPLORE HONGMAPLE <span>↗</span>',prev:"← PREV",next:"NEXT →",liveDemo:"Live demo",source:"Source code",issues:"Issues & feedback",daysUnit:"DAYS",countYear:"DAYS TO THE NEW YEAR",countLunar:"DAYS TO LUNAR NEW YEAR",status:(label,calls)=>"WEBGL SCENE · "+label+" · "+calls+" DRAWS",title:"HongMaple · Seasonal Worlds",bootSub:"Lighting up the 3D worlds…",bootFail:"WebGL could not start · showing reduced mode",fallback:"Your browser could not start the 3D renderer (WebGL). The seasonal experience is available in a reduced visual mode.",closeCard:"Close project card",prevAria:"Previous project",nextAria:"Next project",motionAria:"Pause or resume motion",voice:"VOICE",voiceOnAir:"ON AIR",voicePaused:"PAUSED",voiceTitle:"Listen to HongMaple",voiceKicker:"VOICE GUIDE · 2026 — 2027",voiceReady:"Ready · pick a chapter or play all",voiceIntro:"2026 in review · 2027 outlook · Projects we built",voicePlayAll:"▶ PLAY ALL",voicePause:"PAUSE",voiceResume:"RESUME",voiceStop:"STOP",voiceNote:"Spoken locally by your browser's speech engine · voice and pace follow your system",voiceNoSupport:"Speech synthesis is not supported in this browser. Try Chrome, Edge or Safari.",voiceError:"Voice playback is limited right now — check that a speech voice is installed.",voiceCount:(i,total)=>"PART "+i+" / "+total}
};
let lang="zh";
const L=()=>I18N[lang];
function copyOf(t){
 if(lang==="en")return {label:t.labelEn,eyebrow:t.eyebrowEn,title:t.titleEn,description:t.descriptionEn,hint:t.hintEn};
 return {label:t.label,eyebrow:t.eyebrow,title:t.title,description:t.description,hint:t.hint};
}
const WORLD_ORDER=["maple","globe","newyear","christmas","spring","lantern","mayday","dragonboat","midautumn","national"];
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
 if(kind==="year"){const t=dateAt(current+1,1,1);return {kind:"year",days:daysBetween(now,t)};}
 for(let i=0;i<400;i++){const d=new Date(now.getTime()+i*86400000);const l=lunarParts(d);if(l.month===1&&l.day===1&&i>0)return {kind:"lunar",days:i};}
 return null;
}

/* ------------------------------------------------------------------ *
 * Globals & tiny helpers.
 * ------------------------------------------------------------------ */
let renderer,scene,camera,clock,root,fxLayer,sky,starField,raf=0,paused=false,active="maple",auto=true,lastFrame=0;
let glowTexture=null,leafTexture=null,fireworksTexture=null,ringTexture=null,beamTexture=null,sheenTexture=null;
let beamGroup=null,sheenMesh=null;
const burstLights=[],shocks=[];
const wind={x:0,z:0};
let lastPointer=null;
document.documentElement.dataset.cinema="v4";
function hideBoot(){
 const bootEl=$("boot");
 if(bootEl&&!bootEl.classList.contains("done")){bootEl.classList.add("done");setTimeout(()=>{bootEl.hidden=true;},700);}
 document.body.classList.add("scene-ready");
}
const targets=[],spinTargets=[],driftTargets=[],fallingLeaves=[];
let particles=null,particleVel=null,particleKind="dust";
let sparkFx=null,fireworksSystem=null,trailFx=null;
let waterSystem=null,flagSystem=null,treeState=null,gearsState=null,worksCore=null,globeState=null;
let ballState=null;
const ripples=[],flashes=[];
const pickables=[],workPickables=[],workNodes=[];
const giftPickables=[],giftPops=[];
let treeAnchor=null,trailClock=0,flagBoost=0,frameTick=0,userTone=0,sceneBooted=false;
const mouseTarget=new THREE.Vector2(),cursor={x:0,y:0,seen:false};
let hoveredWork=null;
const audio=createAudioEngine();
let voice=null,voicePanelOpen=false,voicePanelTimer=0,prevVoiceStatus="idle";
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
// Shockwave ring used when a shell detonates: a crisp halo that expands and fades.
function createRingTexture(){
 const size=128,c=document.createElement("canvas");c.width=c.height=size;
 const ctx=c.getContext("2d"),g=ctx.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
 g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(.52,"rgba(255,255,255,.04)");g.addColorStop(.74,"rgba(255,255,255,.85)");g.addColorStop(.82,"rgba(255,255,255,.28)");g.addColorStop(1,"rgba(255,255,255,0)");
 ctx.fillStyle=g;ctx.fillRect(0,0,size,size);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;return tex;
}
// Volumetric light curtain: soft vertical beam that fades at both ends, like stage god-rays.
function createBeamTexture(){
 const w=64,h=256,c=document.createElement("canvas");c.width=w;c.height=h;
 const ctx=c.getContext("2d"),g=ctx.createLinearGradient(0,h,0,0);
 g.addColorStop(0,"rgba(255,255,255,0)");g.addColorStop(.12,"rgba(255,255,255,.62)");g.addColorStop(.55,"rgba(255,255,255,.2)");g.addColorStop(1,"rgba(255,255,255,0)");
 ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 const side=ctx.createLinearGradient(0,0,w,0);
 side.addColorStop(0,"rgba(0,0,0,1)");side.addColorStop(.5,"rgba(0,0,0,0)");side.addColorStop(1,"rgba(0,0,0,1)");
 ctx.globalCompositeOperation="destination-out";ctx.fillStyle=side;ctx.fillRect(0,0,w,h);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true;return tex;
}
// Radial sheen for the ground: a soft specular pool that makes the floor feel polished.
function createSheenTexture(){
 const size=256,c=document.createElement("canvas");c.width=c.height=size;
 const ctx=c.getContext("2d"),g=ctx.createRadialGradient(size/2,size/2,8,size/2,size/2,size/2);
 g.addColorStop(0,"rgba(255,255,255,.5)");g.addColorStop(.35,"rgba(255,255,255,.18)");g.addColorStop(.72,"rgba(255,255,255,.05)");g.addColorStop(1,"rgba(255,255,255,0)");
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
 scene.background=new THREE.Color(t.bg);scene.fog=new THREE.FogExp2(t.fog,.017);
 // Cinema three-point rig: hemisphere bounce + warm key, warm back rim and cool fill for depth.
 root.add(new THREE.HemisphereLight(0xdbe6f5,0x1a1420,1.15));
 const key=new THREE.DirectionalLight(t.accent,2.35);key.position.set(-5,9,7);root.add(key);
 const rim=new THREE.DirectionalLight(t.leaf,.95);rim.position.set(-6.5,4.5,-6);root.add(rim);
 const fill=new THREE.DirectionalLight(0x9ac2ff,.42);fill.position.set(5.5,2.8,5.5);root.add(fill);
 root.add(new THREE.HemisphereLight(t.accent,0x120e17,.32));
 const glow=new THREE.PointLight(t.leaf,26,26);glow.position.set(5,3,-2);root.add(glow);
 // Pool of point lights that flare when a shell bursts, so fireworks actually light the skyline and ground.
 burstLights.length=0;
 for(let i=0;i<3;i++){const p=new THREE.PointLight(0xffd27a,0,26,1.6);p.position.set(0,3,-2);root.add(p);burstLights.push({light:p,intensity:0});}
}
function flashBurstLight(point,color=0xffd27a,power=1){
 if(!burstLights.length)return;
 let slot=burstLights[0];
 for(const b of burstLights)if(b.intensity<slot.intensity)slot=b;
 const target=clamp(34*power,4,46);
 if(target<=slot.intensity)return;
 slot.light.color.set(color);slot.light.position.copy(point);slot.light.position.y+=.4;slot.intensity=target;
}
// Stage light curtains drifting from the horizon — the volumetric atmosphere that sells depth.
function addBeams(t){
 const mobile=innerWidth<700,colors=[t.leaf,t.accent,t.leaf2];
 const group=new THREE.Group();root.add(group);beamGroup=group;
 const count=mobile?4:6;
 for(let i=0;i<count;i++){
  const w=rand(2.6,4.4)*(mobile?.8:1),h=rand(14,19);
  const mat=new THREE.MeshBasicMaterial({map:beamTexture,color:colors[i%3],transparent:true,opacity:rand(.055,.115),depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,fog:false});
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
  const x=(i-(count-1)/2)*rand(2.8,3.6)+rand(-.6,.6);
  beam.position.set(x,rand(4.2,6.2),rand(-9.5,-5.8));
  beam.rotation.z=rand(-.32,.32);
  beam.userData={phase:i*1.3,baseX:x,sway:rand(.25,.55),baseOpacity:mat.opacity,baseTilt:beam.rotation.z};
  group.add(beam);
 }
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
 // Polished-floor sheen: a soft specular pool that catches fireworks and stage light.
 sheenMesh=new THREE.Mesh(new THREE.PlaneGeometry(36,24),new THREE.MeshBasicMaterial({map:sheenTexture,color:t.accent,transparent:true,opacity:.16,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
 sheenMesh.rotation.x=-Math.PI/2;sheenMesh.position.set(0,-1.43,-1.4);root.add(sheenMesh);
 addBeams(t);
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
 const size=kind==="snow"?.32:kind==="petal"?.25:kind==="fireworks"?.16:.24;
 const mat=new THREE.PointsMaterial({color:kind==="petal"?0xf3c26d:t.accent,size,map:glowTexture,transparent:true,opacity:kind==="snow"?.9:.66,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,sizeAttenuation:true});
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
 flashBurstLight(point,color,.25+scale*.14);
 if(scale>=2.4)spawnShock(point,color,scale*.34);
}
function spawnShock(point,color=0xffe7a1,scale=1){
 if(!ringTexture)return;
 let shock=shocks.find(s=>s.life<=0);
 if(!shock){
  if(shocks.length>=8)return;
  const mat=new THREE.SpriteMaterial({map:ringTexture,color,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
  const sprite=new THREE.Sprite(mat);sprite.frustumCulled=false;fxLayer.add(sprite);shock={sprite,life:0,maxLife:.72,scale:1};shocks.push(shock);
 }
 shock.sprite.position.copy(point);shock.sprite.material.color.set(color);shock.sprite.visible=true;
 shock.maxLife=.72;shock.life=.72;shock.scale=scale;shock.sprite.scale.setScalar(scale*.5);shock.sprite.material.opacity=.85;
}
function updateShocks(dt){
 for(const s of shocks){
  if(s.life<=0)continue;
  s.life-=dt;const k=1-Math.max(0,s.life)/s.maxLife;
  s.sprite.scale.setScalar(s.scale*(.5+k*3.6));
  s.sprite.material.opacity=.85*(1-k)*(1-k);
  if(s.life<=0)s.sprite.visible=false;
 }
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
/* ------------------------------------------------------------------ *
 * Globe world ("鸿枫星球"): a hand-turned Three.js Earth with procedural
 * continents, city lights, drifting clouds, a fresnel atmosphere, tilted
 * orbit rings, satellites and seven project beacons wired by great-circle arcs.
 * ------------------------------------------------------------------ */
const GLOBE_CITIES=[
 {workId:"scale-engine",lat:39.9,lon:116.4,city:"北京",cityEn:"Beijing"},
 {workId:"memloom",lat:30.27,lon:120.15,city:"杭州",cityEn:"Hangzhou"},
 {workId:"maple-os",lat:22.54,lon:114.06,city:"深圳",cityEn:"Shenzhen"},
 {workId:"maple-skills",lat:31.23,lon:121.47,city:"上海",cityEn:"Shanghai"},
 {workId:"magpie-plugin-pack",lat:30.57,lon:104.07,city:"成都",cityEn:"Chengdu"},
 {workId:"dsh-plugin-pack",lat:30.59,lon:114.3,city:"武汉",cityEn:"Wuhan"},
 {workId:"maple-strike",lat:23.13,lon:113.26,city:"广州",cityEn:"Guangzhou"}
];
function globeVec(lat,lon,r){
 const phi=(90-lat)*Math.PI/180,theta=(lon+180)*Math.PI/180;
 return new THREE.Vector3(-r*Math.sin(phi)*Math.cos(theta),r*Math.cos(phi),r*Math.sin(phi)*Math.sin(theta));
}
function createGlobeTextures(){
 const W=2048,H=1024;
 const c=document.createElement("canvas");c.width=W;c.height=H;const g=c.getContext("2d");
 const ocean=g.createLinearGradient(0,0,0,H);
 ocean.addColorStop(0,"#07142a");ocean.addColorStop(.42,"#0c2750");ocean.addColorStop(.56,"#103463");ocean.addColorStop(1,"#060f20");
 g.fillStyle=ocean;g.fillRect(0,0,W,H);
 // Soft ocean currents: low-opacity horizontal swells keep the sphere from looking flat.
 for(let i=0;i<46;i++){const y=Math.random()*H;g.fillStyle="rgba(120,180,255,"+(.012+Math.random()*.022).toFixed(3)+")";g.fillRect(0,y,W,2+Math.random()*12);}
 // Graticule
 g.strokeStyle="rgba(165,205,255,.085)";g.lineWidth=1.2;
 for(let lon=-180;lon<=180;lon+=20){const x=(lon+180)/360*W;g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}
 for(let lat=-60;lat<=60;lat+=20){const y=(90-lat)/180*H;g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
 // Continents: biome-tinted fills with a northern highlight and crisp coastlines.
 const BIOME={temperate:"#3c7c62",tropical:"#2e8a60",arid:"#a68a58",boreal:"#4a7770",polar:"#cfdbe6"};
 for(const cont of CONTINENTS){
  g.beginPath();let minY=H,maxY=0;
  cont.pts.forEach(([lon,lat],i)=>{const x=(lon+180)/360*W,y=(90-lat)/180*H;if(y<minY)minY=y;if(y>maxY)maxY=y;i?g.lineTo(x,y):g.moveTo(x,y);});
  g.closePath();
  const grd2=g.createLinearGradient(0,minY,0,maxY);
  grd2.addColorStop(0,"rgba(255,255,255,.18)");grd2.addColorStop(.45,"rgba(255,255,255,0)");grd2.addColorStop(1,"rgba(0,0,0,.2)");
  g.fillStyle=BIOME[cont.biome]||BIOME.temperate;g.fill();
  g.fillStyle=grd2;g.fill();
  g.strokeStyle="rgba(190,225,255,.42)";g.lineWidth=1.6;g.stroke();
 }
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;
 map.anisotropy=renderer.capabilities.getMaxAnisotropy?Math.min(8,renderer.capabilities.getMaxAnisotropy()):4;
 // Night side: warm city-light clusters baked into an emissive map.
 const n=document.createElement("canvas");n.width=1024;n.height=512;const ng=n.getContext("2d");
 ng.fillStyle="#000";ng.fillRect(0,0,1024,512);
 for(const [lat,lon] of CITY_LIGHTS){
  const x=(lon+180)/360*1024,y=(90-lat)/180*512;
  for(let k=0;k<7;k++){
   const px=x+(Math.random()-.5)*22,py=y+(Math.random()-.5)*16,rr=3+Math.random()*9;
   const rg=ng.createRadialGradient(px,py,0,px,py,rr);
   rg.addColorStop(0,"rgba(255,220,150,.95)");rg.addColorStop(.42,"rgba(255,170,90,.42)");rg.addColorStop(1,"rgba(255,150,60,0)");
   ng.fillStyle=rg;ng.fillRect(px-rr,py-rr,rr*2,rr*2);
  }
 }
 for(let k=0;k<280;k++){
  const lon=Math.random()*360-180,lat=(Math.random()*2-1)*56,x=(lon+180)/360*1024,y=(90-lat)/180*512;
  ng.fillStyle="rgba(255,205,130,"+(.12+Math.random()*.4).toFixed(2)+")";ng.fillRect(x,y,1.3,1.3);
 }
 const night=new THREE.CanvasTexture(n);night.colorSpace=THREE.SRGBColorSpace;
 // Clouds: soft banded ellipses on a transparent canvas.
 const cl=document.createElement("canvas");cl.width=1024;cl.height=512;const cg=cl.getContext("2d");
 for(let i=0;i<96;i++){
  const x=Math.random()*1024,y=Math.random()*512,r=26+Math.random()*88;
  const rg=cg.createRadialGradient(x,y,0,x,y,r),a=.05+Math.random()*.15;
  rg.addColorStop(0,"rgba(255,255,255,"+a.toFixed(3)+")");rg.addColorStop(1,"rgba(255,255,255,0)");
  cg.fillStyle=rg;cg.beginPath();cg.ellipse(x,y,r*1.7,r*.5,0,0,Math.PI*2);cg.fill();
 }
 const clouds=new THREE.CanvasTexture(cl);clouds.wrapS=THREE.RepeatWrapping;
 return {map,night,clouds};
}
function addGlobe(t){
 const mobile=innerWidth<700;
 const R=mobile?1.62:2.2;
 const center=new THREE.Vector3(mobile?0:3.72,mobile?.26:.78,-1.25);
 const group=new THREE.Group();group.position.copy(center);group.rotation.z=mobile?-.1:-.17;root.add(group);
 const tilt=new THREE.Group();group.add(tilt);
 const spin=new THREE.Group();spin.rotation.y=THREE.MathUtils.degToRad(-105-90);tilt.add(spin);
 const textures=createGlobeTextures();
 const earthMat=new THREE.MeshStandardMaterial({map:textures.map,emissiveMap:textures.night,emissive:new THREE.Color(0xffb45c),emissiveIntensity:.95,roughness:.7,metalness:.1});
 const earth=new THREE.Mesh(new THREE.SphereGeometry(R,96,64),earthMat);spin.add(earth);
 const cloudMat=new THREE.MeshStandardMaterial({map:textures.clouds,transparent:true,opacity:.52,depthWrite:false,roughness:1,metalness:0});
 const cloudMesh=new THREE.Mesh(new THREE.SphereGeometry(R*1.014,64,48),cloudMat);spin.add(cloudMesh);
 // Fresnel atmosphere shell rendered from the inside for a soft blue limb.
 const atmoMat=new THREE.ShaderMaterial({
  transparent:true,blending:THREE.AdditiveBlending,side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{uColor:{value:new THREE.Color(0x5ea9ff)},uPower:{value:2.7},uIntensity:{value:1.15}},
  vertexShader:"varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }",
  fragmentShader:"varying vec3 vN; varying vec3 vV; uniform vec3 uColor; uniform float uPower; uniform float uIntensity; void main(){ float rim=pow(1.0-abs(dot(normalize(vN),normalize(vV))),uPower); gl_FragColor=vec4(uColor*rim*uIntensity,rim*.9); }"
 });
 const atmo=new THREE.Mesh(new THREE.SphereGeometry(R*1.09,64,48),atmoMat);group.add(atmo);
 const halo=glowSprite(0x5ea9ff,mobile?4.0:6.2,.3);halo.position.copy(center);root.add(halo);
 // Deep-space haze sprites behind the planet.
 const neb1=glowSprite(0x3d6fb8,mobile?9:15,.16);neb1.position.set(center.x-3.4,center.y+2.4,-12);root.add(neb1);
 const neb2=glowSprite(0xc56a45,mobile?7:12,.12);neb2.position.set(center.x+4.2,center.y-2.2,-13);root.add(neb2);
 // Tilted orbital rings + satellites.
 const ringGroup=new THREE.Group();group.add(ringGroup);
 const ringSpecs=[[1.33,.36,t.leaf],[1.52,.26,t.leaf2],[1.72,.16,0xffffff]];
 for(let i=0;i<ringSpecs.length;i++){
  const [mul,op,col]=ringSpecs[i];
  const ring=new THREE.Mesh(new THREE.TorusGeometry(R*mul,.011,8,180),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
  ring.rotation.x=Math.PI/2.25+i*.2;ring.rotation.y=i*.34;ringGroup.add(ring);
 }
 const satellites=[];
 for(let i=0;i<2;i++){
  const pivot=new THREE.Group();pivot.rotation.x=Math.PI/2.25+i*.2;pivot.rotation.y=(i?1.2:.4);
  const dot=glowSprite(i?t.leaf2:t.leaf,mobile?.3:.42,.95);dot.position.set(R*(1.42+i*.2),0,0);pivot.add(dot);
  const ring2=mesh(new THREE.TorusGeometry(mobile?.08:.12,.01,6,24),new THREE.MeshBasicMaterial({color:i?t.leaf2:t.leaf,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),0,0,0,pivot);ring2.rotation.x=Math.PI/2;dot.add(ring2);
  ringGroup.add(pivot);satellites.push({pivot,speed:i?-.22:.3});
 }
 // Project beacons anchored on real cities.
 const markers=[],arcs=[];
 const HQ=GLOBE_CITIES[GLOBE_CITIES.length-1];
 const hqVec=globeVec(HQ.lat,HQ.lon,R*1.004);
 for(const m of GLOBE_CITIES){
  const work=WORKS.find(w=>w.id===m.workId);if(!work)continue;
  const pos=globeVec(m.lat,m.lon,R*1.006);
  const holder=new THREE.Group();holder.position.copy(pos);spin.add(holder);
  holder.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),pos.clone().normalize());
  const glow=glowSprite(work.accent,mobile?.56:.76,.42);holder.add(glow);
  const core=mesh(new THREE.SphereGeometry(mobile?.04:.055,12,10),new THREE.MeshBasicMaterial({color:work.accent,toneMapped:false}),0,0,mobile?.02:.03,holder);
  const ring=mesh(new THREE.TorusGeometry(mobile?.11:.16,.012,8,40),new THREE.MeshBasicMaterial({color:work.accent,transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}),0,0,mobile?.03:.045,holder);
  const hit=new THREE.Mesh(new THREE.SphereGeometry(mobile?.34:.42,10,8),new THREE.MeshBasicMaterial({visible:false}));
  hit.userData.workId=work.id;hit.userData.city=m;holder.add(hit);workPickables.push(hit);
  markers.push({work,m,holder,glow,ring,core,hover:0,phase:Math.random()*6.28,base:1});
  if(m!==HQ && m.workId!==HQ.workId){
   const end=pos.clone().multiplyScalar(1.004);
   const mid=hqVec.clone().add(end).multiplyScalar(.5).normalize().multiplyScalar(R*(1.16+.14*hqVec.distanceTo(end)/(2*R)));
   const curve=new THREE.QuadraticBezierCurve3(hqVec.clone(),mid,end);
   const pts=curve.getPoints(52);
   const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:work.accent,transparent:true,opacity:.34,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
   spin.add(line);
   const pulse=glowSprite(work.accent,mobile?.16:.24,.9);spin.add(pulse);
   arcs.push({curve,pulse,speed:.14+Math.random()*.1,offset:Math.random()});
  }
 }
 globeState={group,tilt,spin,earth,cloudMesh,earthMat,atmo,atmoMat,halo,ringGroup,satellites,markers,arcs,textures,R,center,cloudTilt:0};
 document.body.dataset.globeMarkers=String(markers.length);
}
function updateGlobe(dt,time){
 const gs=globeState;if(!gs)return;
 gs.spin.rotation.y+=dt*(orbit.dragging?.24:.09);
 gs.cloudMesh.rotation.y+=dt*.016;
 gs.ringGroup.rotation.y+=dt*.05;
 gs.atmoMat.uniforms.uIntensity.value=1.12+.2*Math.sin(time*.7);
 for(const s of gs.satellites)s.pivot.rotation.z+=s.speed*dt;
 for(const a of gs.arcs){const u=(time*a.speed+a.offset)%1;a.pulse.position.copy(a.curve.getPointAt(u));a.pulse.material.opacity=.45+.45*Math.sin(u*Math.PI);}
 for(const mk of gs.markers){
  mk.hover+=((hoveredWork===mk.work.id?1:0)-mk.hover)*Math.min(1,dt*9);
  const pulse=.5+.5*Math.sin(time*2.1+mk.phase);
  mk.holder.scale.setScalar(1+mk.hover*.6+pulse*.05);
  mk.glow.material.opacity=.3+.46*mk.hover+.16*pulse;
  mk.ring.rotation.z+=dt*(.5+mk.hover*2.4);
  mk.ring.material.opacity=.5+.45*mk.hover;
 }
 document.body.dataset.globeTicks=String(Number(document.body.dataset.globeTicks||0)+1);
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
 const c=copyOf(t);
 $("eyebrow").textContent=c.eyebrow;
 $("headline").innerHTML=c.title[0]+"<br><em>"+c.title[1]+"</em>";
 $("description").textContent=c.description;
 const cd=t.countdown?nextCountdown(t.countdown):null;
 $("countdown").hidden=!cd;
 if(cd){$("count-label").textContent=cd.kind==="year"?L().countYear:L().countLunar;$("count-value").textContent=String(cd.days).padStart(3,"0")+" "+L().daysUnit;}
 const worksButton=$("works-button");if(worksButton)worksButton.setAttribute("aria-pressed",String(active==="works"));
 const hint=$("hint");
 if(hint&&c.hint){
  hint.textContent=innerWidth<700?c.hint.replace("SCROLL TO ZOOM","PINCH TO ZOOM").replace("滚轮缩放","双指缩放"):c.hint;
  hint.classList.add("show");clearTimeout(updateCopy.timer);updateCopy.timer=setTimeout(()=>hint.classList.remove("show"),5600);
 }
}
/* ------------------------------------------------------------------ *
 * Voice guide ("语音导览"): chapters, panel, captions and playback state.
 * ------------------------------------------------------------------ */
function refreshVoiceCopy(){
 const ui=L();
 const set=(id,text)=>{const el=$(id);if(el)el.textContent=text;};
 set("voice-kicker",ui.voiceKicker);set("voice-title",ui.voiceTitle);
 for(const b of document.querySelectorAll(".voice-chapter")){
  const c=chapterById(b.dataset.chapter);if(!c)continue;
  const strong=b.querySelector("strong"),em=b.querySelector("em");
  if(strong)strong.textContent=labelOf(c,lang);
  if(em)em.textContent=subOf(c,lang);
  b.setAttribute("aria-label",labelOf(c,lang)+" · "+subOf(c,lang));
 }
}
function syncVoiceChrome(s){
 const ui=L(),btn=$("voice-toggle"),lbl=$("voice-toggle-label"),panel=$("voice-panel");
 if(btn){btn.classList.toggle("speaking",!!(s&&s.speaking&&!s.paused));btn.classList.toggle("paused",!!(s&&s.paused));btn.setAttribute("aria-pressed",String(!!(s&&s.speaking)));btn.setAttribute("aria-expanded",String(voicePanelOpen));}
 if(lbl)lbl.textContent=!s?ui.voice:(s.speaking&&!s.paused?ui.voiceOnAir:(s.paused?ui.voicePaused:ui.voice));
 if(!panel||!s)return;
 const playing=s.speaking&&!s.paused;
 panel.classList.toggle("speaking",playing);panel.classList.toggle("paused",!!s.paused);panel.classList.toggle("error",s.status==="error");
 const errorText=s.error==="unsupported"?ui.voiceNoSupport:ui.voiceError;
 const label=$("voice-now-label"),sub=$("voice-subtitle"),bar=$("voice-progress-bar"),count=$("voice-count");
 if(label)label.textContent=s.status==="error"?errorText:(s.status==="idle"?ui.voiceReady:((s.paused?ui.voicePaused:ui.voiceOnAir)+(s.chapterLabel?" · "+s.chapterLabel:"")));
 if(sub)sub.textContent=s.status==="idle"?ui.voiceIntro:(s.status==="error"?errorText:(s.subtitle||ui.voiceIntro));
 if(bar)bar.style.width=(s.status==="idle"||s.status==="error"?0:s.progress)+"%";
 if(count)count.textContent=s.index?ui.voiceCount(s.index,s.total):"";
 const play=$("voice-play");if(play)play.textContent=s.speaking?(s.paused?ui.voiceResume:ui.voicePause):ui.voicePlayAll;
 const stop=$("voice-stop");if(stop)stop.hidden=!s.speaking;
 for(const b of document.querySelectorAll(".voice-chapter")){const on=s.chapterId===b.dataset.chapter;b.setAttribute("aria-pressed",String(on));b.classList.toggle("playing",on&&playing);}
 const note=$("voice-note");if(note)note.textContent=!s.supported?ui.voiceNoSupport:(s.status==="error"?ui.voiceError:ui.voiceNote);
}
function onVoiceState(s){
 syncVoiceChrome(s);
 document.body.dataset.voiceState=s.status;
 document.body.dataset.voiceChapter=s.chapterId||"";
 document.body.dataset.voiceProgress=String(s.progress);
 if(s.speaking&&!s.paused)audio.duck(.2);else audio.unduck();
 if(prevVoiceStatus!=="idle"&&prevVoiceStatus!=="error"&&s.status==="idle")audio.chime();
 prevVoiceStatus=s.status;
}
function onVoiceError(message){
 const note=$("voice-note");if(!note)return;
 note.textContent=message==="unsupported"?L().voiceNoSupport:L().voiceError;
}
function buildVoiceUi(){
 const list=$("voice-chapters");
 if(list){
  list.replaceChildren();
  for(const c of BRIEFING_CHAPTERS){
   const b=document.createElement("button");b.type="button";b.className="voice-chapter";b.dataset.chapter=c.id;b.setAttribute("aria-pressed","false");
   b.innerHTML='<span class="voice-chapter-no">'+c.no+'</span><span class="voice-chapter-text"><strong></strong><em></em></span><span class="voice-eq" aria-hidden="true"><i></i><i></i><i></i></span>';
   b.addEventListener("click",()=>{audio.unlock();audio.tick();if(voice)voice.play(c.id);});
   list.append(b);
  }
 }
 const vt=$("voice-toggle");if(vt)vt.addEventListener("click",()=>{audio.unlock();toggleVoicePanel();});
 const vc=$("voice-close");if(vc)vc.addEventListener("click",()=>toggleVoicePanel(false));
 const vp=$("voice-play");
 if(vp)vp.addEventListener("click",()=>{
  audio.unlock();if(!voice)return;
  const s=voice.getState();
  if(s.speaking){if(s.paused)voice.resume();else voice.pause();}
  else voice.play(ALL_CHAPTER_ID);
 });
 const vs=$("voice-stop");if(vs)vs.addEventListener("click",()=>{if(voice)voice.stop();});
 refreshVoiceCopy();
 if(voice)syncVoiceChrome(voice.getState());
}
function toggleVoicePanel(force){
 const panel=$("voice-panel");if(!panel)return;
 const next=typeof force==="boolean"?force:!voicePanelOpen;
 voicePanelOpen=next;clearTimeout(voicePanelTimer);
 if(next){panel.hidden=false;requestAnimationFrame(()=>panel.classList.add("open"));}
 else{panel.classList.remove("open");voicePanelTimer=setTimeout(()=>{if(!voicePanelOpen)panel.hidden=true;},280);}
 const btn=$("voice-toggle");if(btn)btn.setAttribute("aria-expanded",String(next));
 if(voice)syncVoiceChrome(voice.getState());
}

function refreshChrome(){
 const ui=L();
 refreshVoiceCopy();
 document.documentElement.lang=lang==="zh"?"zh-CN":"en";
 document.body.classList.toggle("lang-zh",lang==="zh");
 document.body.classList.toggle("lang-en",lang==="en");
 document.title=ui.title;
 const langButton=$("lang-toggle");
 if(langButton){langButton.textContent=ui.langSwitch;langButton.setAttribute("aria-pressed",String(lang==="en"));langButton.setAttribute("aria-label",lang==="zh"?"Switch to English":"切换为中文");}
 const worksButton=$("works-button");if(worksButton)worksButton.textContent=ui.works;
 const autoButton=$("auto-theme");if(autoButton)autoButton.textContent=ui.auto;
 for(const b of document.querySelectorAll(".theme-button")){const t=THEMES[b.dataset.theme];if(t)b.textContent=copyOf(t).label;}
 const soundButton=$("sound-toggle");
 if(soundButton){const s=audio.state();soundButton.setAttribute("aria-pressed",String(s.enabled));soundButton.textContent=s.enabled?ui.soundOn:ui.soundOff;}
 const motionButton=$("motion-toggle");
 if(motionButton){const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;motionButton.textContent=paused?ui.resume:(reduced?ui.reduced:ui.pause);motionButton.setAttribute("aria-label",ui.motionAria);}
 const dockLabel=$("dock-label");if(dockLabel)dockLabel.textContent=ui.dock;
 const footHint=$("hint");if(footHint&&!footHint.classList.contains("show")&&!active)footHint.textContent=ui.hintFoot;
 const interactionHint=$("interaction-hint");if(interactionHint)interactionHint.textContent=ui.hintFoot;
 const primary=$("primary-link");if(primary)primary.innerHTML=ui.cta;
 const live=$("live-label");if(live)live.textContent=ui.live;
 const bootSub=$("boot-sub");if(bootSub&&!bootSub.dataset.locked)bootSub.textContent=ui.bootSub;
 const fallback=$("fallback-title");if(fallback)fallback.textContent=ui.bootFail;
 const fallbackText=$("fallback-text");if(fallbackText)fallbackText.textContent=ui.fallback;
 const card=$("work-card");if(card){const closeBtn=$("work-card-close");if(closeBtn)closeBtn.setAttribute("aria-label",ui.closeCard);const prev=$("work-card-prev");if(prev){prev.textContent=ui.prev;prev.setAttribute("aria-label",ui.prevAria);}const next=$("work-card-next");if(next){next.textContent=ui.next;next.setAttribute("aria-label",ui.nextAria);}}
 if(voice)syncVoiceChrome(voice.getState());else syncVoiceChrome(null);
}
function setLang(next,persist=true){
 lang=next==="en"?"en":"zh";
 if(persist){try{localStorage.setItem("hm-experience-lang",lang);}catch{}}
 if(voice&&voice.getState().speaking)voice.stop();
 refreshChrome();
 if(scene&&active){updateCopy(THEMES[active]);}
 const openId=document.body.dataset.activeWork;
 if(openId)openWorkCard(openId,true);
}
function buildDock(){
 const list=$("theme-list");
 for(const id of WORLD_ORDER){
  const b=document.createElement("button");b.type="button";b.className="theme-button";b.dataset.theme=id;b.setAttribute("aria-pressed","false");
  b.addEventListener("click",()=>{auto=false;$("auto-theme").setAttribute("aria-pressed","false");setScene(id);});
  list.append(b);
 }
 $("auto-theme").addEventListener("click",()=>{auto=true;$("auto-theme").setAttribute("aria-pressed","true");setScene(selectTheme(new Date()));});
 const worksButton=$("works-button");
 if(worksButton)worksButton.addEventListener("click",()=>{auto=false;$("auto-theme").setAttribute("aria-pressed","false");setScene(active==="works"?selectTheme(new Date()):"works");});
 const langButton=$("lang-toggle");
 if(langButton)langButton.addEventListener("click",()=>setLang(lang==="zh"?"en":"zh"));
 refreshChrome();
}
function openWorkCard(id,reopen=false){
 const work=WORKS.find(w=>w.id===id);if(!work)return;
 const index=WORKS.indexOf(work),zh=lang==="zh",ui=L();
 $("work-card-kicker").textContent=zh?work.tags:work.tagsEn;
 $("work-card-title").textContent=work.name;
 $("work-card-tagline").textContent=zh?work.taglineZh:work.tagline;
 $("work-card-summary").textContent=zh?work.summary:work.summaryEn;
 const stats=$("work-card-stats");stats.replaceChildren();
 for(const chip of (zh?work.chips:work.chipsEn)){const li=document.createElement("li");li.textContent=chip;stats.append(li);}
 const links=$("work-card-links");links.replaceChildren();
 const addLink=(href,label,primary)=>{const a=document.createElement("a");a.href=href;a.textContent=label;a.target="_blank";a.rel="noopener noreferrer";if(primary)a.className="primary-link";links.append(a);};
 addLink(work.siteUrl,ui.liveDemo,true);
 addLink(work.githubUrl,ui.source,false);
 addLink(work.githubUrl+"/issues",ui.issues,false);
 const indexEl=$("work-card-index");if(indexEl)indexEl.textContent=(index+1)+" / "+WORKS.length;
 const backdrop=$("work-card-backdrop");backdrop.hidden=false;
 document.body.dataset.activeWork=id;
 requestAnimationFrame(()=>backdrop.classList.add("open"));
 if(!reopen){$("work-card-close").focus();audio.cardOpen();}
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
function setTooltip(work,place){
 const tip=$("work-tip");if(!tip)return;
 if(!work){tip.hidden=true;return;}
 tip.textContent=work.name+(place?" · "+place:"")+" · "+(lang==="zh"?work.taglineZh:work.tagline);
 tip.hidden=false;
 const x=clamp(cursor.x+18,12,innerWidth-260),y=clamp(cursor.y+16,12,innerHeight-60);
 tip.style.transform="translate("+x+"px,"+y+"px)";
}

/* ------------------------------------------------------------------ *
 * Interaction: orbit (drag), zoom (wheel/pinch), click-to-poke, hover.
 * ------------------------------------------------------------------ */
function ndcFrom(clientX,clientY){return new THREE.Vector2((clientX/innerWidth)*2-1,-(clientY/innerHeight)*2+1);}
function rayFromEvent(clientX,clientY){raycaster.setFromCamera(ndcFrom(clientX,clientY),camera);return raycaster;}
function setHover(id,work,place){
 if(hoveredWork!==id||setHover.place!==(place||null)){hoveredWork=id;setHover.place=place||null;setTooltip(work||null,place||null);}
}
/* On the globe, beacons on the far side are hidden by the planet mesh but their
 * invisible hit spheres are still raycastable — only accept front-facing ones. */
function frontGlobeHit(hit){
 if(active!=="globe"||!globeState)return true;
 const mk=globeState.markers.find(m=>m.work.id===hit.object.userData.workId);if(!mk)return true;
 const wp=new THREE.Vector3(),center=new THREE.Vector3();
 mk.holder.getWorldPosition(wp);globeState.group.getWorldPosition(center);
 const normal=wp.clone().sub(center).normalize();
 const toCam=camera.position.clone().sub(wp).normalize();
 return normal.dot(toCam)>.06;
}
function updateHover(clientX,clientY){
 if((active!=="works"&&active!=="globe")||orbit.dragging)return;
 raycaster.setFromCamera(ndcFrom(clientX,clientY),camera);
 const hits=raycaster.intersectObjects(workPickables,false);
 const hit=hits.find(h=>h.object.userData.workId&&frontGlobeHit(h));
 let work=null,place=null;
 if(hit){
  work=WORKS.find(w=>w.id===hit.object.userData.workId)||null;
  if(work&&active==="globe"){
   const mk=globeState&&globeState.markers.find(m=>m.work.id===work.id),city=mk&&mk.m;
   place=city?(lang==="zh"?city.city:city.cityEn):null;
  }
 }
 setHover(hit?hit.object.userData.workId:null,work,place);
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
 const t=THEMES[active];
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
 if(active==="globe"){
  const hits=raycaster.intersectObjects(workPickables,false);
  const hit=hits.find(h=>h.object.userData.workId&&frontGlobeHit(h));
  if(hit){
   bump("userPokes");bump("globePicks");
   const mk=globeState&&globeState.markers.find(m=>m.work.id===hit.object.userData.workId);
   if(mk){const wp=new THREE.Vector3();mk.holder.getWorldPosition(wp);spawnFlash(wp,mk.work.accent,3.2);spawnBurst(sparkFx.pool,[wp.x,wp.y,wp.z],54);}
   audio.chime();openWorkCard(hit.object.userData.workId);return;
  }
  bump("userPokes");bump("globePings");
  spawnBurst(sparkFx.pool,[hitPoint.x,hitPoint.y,hitPoint.z],46);
  spawnFlash(hitPoint,t.accent,2.4);
  audio.sonar(clamp(hitPoint.x/8,-.9,.9));
  return;
 }
 bump("userPokes");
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
 if(lastPointer){const wx=e.clientX-lastPointer.x,wy=e.clientY-lastPointer.y;if(Math.abs(wx)+Math.abs(wy)<180){wind.x=clamp(wind.x+wx*.0035,-1.8,1.8);wind.z=clamp(wind.z-wy*.0018,-.9,.9);}}
 lastPointer={x:e.clientX,y:e.clientY};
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
 if(active==="works"||active==="globe")updateHover(e.clientX,e.clientY);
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
 if(globeState&&globeState.textures){for(const key in globeState.textures){try{globeState.textures[key].dispose();}catch{}}}
 globeState=null;beamGroup=null;sheenMesh=null;shocks.length=0;burstLights.length=0;wind.x=0;wind.z=0;
 hoveredWork=null;flagBoost=0;trailClock=0;giftPickables.length=0;giftPops.length=0;hideCharge();
 delete document.body.dataset.activeWork;delete document.body.dataset.burstPower;setTooltip(null);closeWorkCard();
}
function setScene(id){
 if(!THEMES[id])return;
 active=id;const t=THEMES[id];
 const fade=$("scene-fade");
 if(fade&&sceneBooted){fade.classList.add("on");clearTimeout(setScene.fadeTimer);setScene.fadeTimer=setTimeout(()=>fade.classList.remove("on"),120);}
 clearScene();
 resetOrbit();
 addLights(t);makeSky(t);addStars(t);if(t.kind!=="globe")makeGround(t);else addBeams(t);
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
 else if(t.kind==="globe")addGlobe(t);
 else if(t.kind==="works")addWorks(t);
 if(t.kind==="fireworks"||t.kind==="spring"||t.kind==="flag")initFireworks();
 makeParticles(t,t.kind==="christmas"?"snow":t.kind==="spring"?"petal":t.kind==="fireworks"?"fireworks":t.kind==="boat"?"spray":t.kind==="lantern"?"petal":"dust");
 updateCopy(t);
 document.body.dataset.theme=id;
 document.querySelectorAll(".theme-button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.theme===id)));
 $("scene-status").textContent=L().status(copyOf(t).label,renderer.info.render.calls);
 audio.setScene(id);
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
 // Wind field: pointer streaks nudge drifting particles, then settle.
 wind.x*=Math.exp(-dt*3.4);wind.z*=Math.exp(-dt*3.4);
 if(beamGroup){
  for(const beam of beamGroup.children){
   const u=beam.userData;
   beam.position.x=u.baseX+Math.sin(time*.16+u.phase)*u.sway;
   beam.rotation.z=u.baseTilt+Math.sin(time*.24+u.phase)*.085;
   beam.material.opacity=u.baseOpacity*(.72+.28*Math.sin(time*.5+u.phase*2));
  }
 }
 if(sheenMesh){sheenMesh.material.opacity=.15+.05*Math.sin(time*.9);const ss=1+Math.sin(time*.6)*.04;sheenMesh.scale.set(ss,ss,1);}
 for(const b of burstLights){if(b.intensity>0){b.intensity=Math.max(0,b.intensity-dt*52);b.light.intensity=b.intensity;}}
 for(const x of targets){x.obj.position.y+=Math.sin(time+x.phase)*x.amp*dt;if(x.obj.rotation)x.obj.rotation.y+=dt*.08;}
 if(particles){
  const a=particles.geometry.attributes.position;
  for(let i=0;i<a.count;i++){
   let y=a.getY(i)+particleVel[i*3+1]*dt,x=a.getX(i)+(particleVel[i*3]+wind.x)*dt;
   const wrapTop=particleKind==="snow"||particleKind==="petal"?11:10;
   if(y>wrapTop)y=-2;if(y<-2)y=wrapTop;if(x>14)x=-14;if(x<-14)x=14;
   a.setXYZ(i,x,y,a.getZ(i)+(particleVel[i*3+2]+wind.z*.5)*dt);
  }
  a.needsUpdate=true;
 }
 if(fireworksSystem)updateFireworks(dt);
 updateSparkFx(dt,2.05);updateFxPools(dt);updateShocks(dt);updateLeafBurst(dt);updateTrail(dt);updateGiftPops(dt);updateChargeUi();
 updateGlobe(dt,time);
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
 $("scene-status").textContent=L().status(copyOf(THEMES[active]).label,renderer.info.render.calls);
 if(document.body.dataset.sceneReady!=="true"){document.body.dataset.sceneReady="true";hideBoot();}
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
   else{const node=workNodes.find(n=>n.id===id),mk=globeState&&globeState.markers.find(m=>m.work.id===id);obj=node?node.hit:(mk?mk.holder:null);}
   if(!obj)return null;
   obj.getWorldPosition(tmpV2);tmpV2.project(camera);
   return {x:(tmpV2.x*.5+.5)*innerWidth,y:(-tmpV2.y*.5+.5)*innerHeight};
  },
  state(){return {theme:active,yaw:orbit.yaw,pitch:orbit.pitch,dist:orbit.dist,works:workNodes.map(n=>n.id),globe:!!globeState,globeMarkers:globeState?globeState.markers.map(m=>m.work.id):[],hovered:hoveredWork,lang,sound:audio.state().enabled,audio:audio.state(),voice:voice?voice.getState():null};},
  sound(){return audio.state();},
  voice(){return voice?voice.getState():null;}
 };
}
function boot(){
 try{
  glowTexture=createGlowTexture();leafTexture=createLeafTexture();
  ringTexture=createRingTexture();beamTexture=createBeamTexture();sheenTexture=createSheenTexture();
  const params=new URLSearchParams(location.search);
  let savedLang=null;try{savedLang=localStorage.getItem("hm-experience-lang");}catch{}
  lang=params.get("lang")==="en"||params.get("lang")==="zh"?params.get("lang"):(savedLang==="en"||savedLang==="zh"?savedLang:"zh");
  const canvas=$("world");
  renderer=new THREE.WebGLRenderer({canvas,antialias:innerWidth>700,alpha:false,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth<700?1.5:2));
  renderer.setSize(innerWidth,innerHeight);
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;
  scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(43,innerWidth/innerHeight,.1,140);
  camera.position.set(0,3,15);clock=new THREE.Clock();
  orbit.baseDist=baseDistForViewport();orbit.dist=orbit.tDist=orbit.baseDist;
  voice=createVoiceGuide({getLang:()=>lang,onState:onVoiceState,onError:onVoiceError});
  buildVoiceUi();
  buildDock();exposeDebugApi();
  const requested=params.get("theme");
  if(ORDER.includes(requested)){auto=false;$("auto-theme").setAttribute("aria-pressed","false");setScene(requested);}
  else setScene(selectTheme(new Date()));
  const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(!reduced)animate(0);
  else{renderer.render(scene,camera);document.body.dataset.sceneReady="true";hideBoot();}
  addEventListener("resize",resize,{passive:true});
  addEventListener("pointerdown",()=>audio.unlock(),{capture:true,passive:true});
  addEventListener("pointerdown",onPointerDown);
  addEventListener("pointermove",onPointerMove,{passive:true});
  addEventListener("pointerup",onPointerUp);
  addEventListener("pointercancel",onPointerUp);
  canvas.addEventListener("wheel",e=>{e.preventDefault();orbit.tDist=clamp(orbit.tDist+e.deltaY*.014,orbit.baseDist*.6,orbit.baseDist*1.5);},{passive:false});
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  $("motion-toggle").addEventListener("click",()=>{
   paused=!paused;$("motion-toggle").setAttribute("aria-pressed",String(paused));refreshChrome();
   if(paused){cancelAnimationFrame(raf);raf=0;clock.stop();}else{clock.start();lastFrame=0;if(!raf)animate(0);}
  });
  addEventListener("keydown",e=>{
   if(e.key==="Escape"){
    const backdropNow=$("work-card-backdrop");
    if(backdropNow&&!backdropNow.hidden){closeWorkCard();return;}
    if(voicePanelOpen){toggleVoicePanel(false);return;}
    return;
   }
   const backdrop=$("work-card-backdrop");
   if(backdrop&&!backdrop.hidden&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){navigateWork(e.key==="ArrowRight"?1:-1);return;}
   if(e.key==="ArrowLeft"||e.key==="ArrowRight"){
    const i=ORDER.indexOf(active),next=ORDER[(i+(e.key==="ArrowRight"?1:ORDER.length-1))%ORDER.length];
    auto=false;$("auto-theme").setAttribute("aria-pressed","false");setScene(next);
   }
  });
  const soundButton=$("sound-toggle");
  if(soundButton){
   const syncSound=()=>{const s=audio.state();soundButton.setAttribute("aria-pressed",String(s.enabled));soundButton.textContent=s.enabled?L().soundOn:L().soundOff;};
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
  if(reduced){$("motion-toggle").disabled=true;refreshChrome();}
 }catch(error){
  console.error("3D scene failed:",error);
  $("fallback").hidden=false;$("world").hidden=true;
  const bootEl=$("boot");if(bootEl)bootEl.hidden=true;
  refreshChrome();
  $("scene-status").textContent=L().bootFail;
  document.body.dataset.sceneReady="fallback";
 }
}
boot();
