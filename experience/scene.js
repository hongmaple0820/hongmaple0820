import * as THREE from "three";
import { createSparkPool, spawnBurst, stepSparkPool, sparkFade, SHELL_TYPES, MAX_SPARK_CAPACITY } from "./fireworks-core.mjs";
import { WORKS, ONLINE_WORKS, ALL_WORKS } from "./works-data.mjs";
import { createAudioEngine } from "./audio.mjs";
import { BRIEFING_CHAPTERS, ALL_CHAPTER_ID, chapterById, labelOf, subOf } from "./briefing-data.mjs";
import { createVoiceGuide } from "./voice.mjs";
import { selectTheme, getFestivalCountdown } from "./calendar.mjs";
import {
  addGlobeWorld, setGlobeLayer, setGlobeZoom, setGlobeProbe, clearGlobeProbe,
  flyGlobeToWork, flyGlobeToLatLon, startGlobeTour, stopGlobeTour, setGlobeSolarTimelapse,
  setGlobeOption, applyGlobeOpticsPreset, getGlobeOptions, refreshGlobeDetailTile,
  updateGlobeWorld, vecToLatLon, findNearestPlace, getGlobeAltitudeKm, globeVec,
  GLOBE_MIN_ZOOM, GLOBE_MAX_ZOOM
} from "./globe-world.mjs";
import { GEO_LANDMARKS, WORLD_CITIES } from "./globe-data.mjs";
import { createDiorama, triggerDioramaShock, updateDiorama } from "./dioramas.mjs";
import {
  createLeafTexture, buildMapleWorld, buildFireworksTown, buildChristmas,
  buildSpringScene, buildLanternFestival, buildMoon, buildBoat, buildGears,
  buildFlag, createEmblem
} from "./seasonal-builders.mjs";

const THEMES = {
  maple: { label: "枫季", labelEn: "MAPLE", eyebrow: "枫季 · 数字世界", eyebrowEn: "HONGMAPLE · SIGNATURE WORLD", title: ["一叶知秋，", "万象由此生长。"], titleEn: ["A world in", "quiet motion."], description: "一棵会呼吸的枫树，把季节、代码与光揉进同一片暮色。自由拖拽环绕，点枫树摇落满树枫叶。", descriptionEn: "A living maple landscape. Drag 360° to orbit, scroll to zoom, and click the tree to shake its leaves loose.", hint: "点枫树摇落枫叶 · 自由拖拽 360° · 滚轮缩放", hintEn: "CLICK THE MAPLE TREE · DRAG 360° TO ORBIT · SCROLL TO ZOOM", bg: 0x101923, fog: 0x1c3038, ground: 0x14201d, leaf: 0xc85e43, leaf2: 0xe59a63, accent: 0xe9b68a, kind: "maple" },
  newyear: { label: "跨年", labelEn: "NEW YEAR", eyebrow: "跨年 · 新章将启", eyebrowEn: "NEW YEAR · A NEW CHAPTER", title: ["下一章，", "从今夜起笔。"], titleEn: ["The next", "chapter begins."], description: "午夜天际线、拖尾礼花弹与精准节气倒计时。点夜空任意处放烟花，按住蓄力放更大礼花。", descriptionEn: "A midnight skyline, trailing shells and accurate countdowns. Click anywhere to launch — hold to charge a bigger burst.", hint: "点夜空放烟花 · 按住蓄力 · 可点「盛大烟花汇演」", hintEn: "CLICK SKY TO LAUNCH · HOLD TO CHARGE · TRY FINALE", bg: 0x0b1526, fog: 0x203756, ground: 0x0d1826, leaf: 0xf5b85c, leaf2: 0xff8a65, accent: 0xffe8bd, kind: "fireworks", countdown: "newyear" },
  christmas: { label: "圣诞", labelEn: "CHRISTMAS", eyebrow: "冬日灯火 · 极光与雪", eyebrowEn: "WINTER LIGHTS · AURORA", title: ["一点雪，", "一整个冬天的魔法。"], titleEn: ["A little", "winter magic."], description: "漫天极光、挂满暖灯的圣诞树与温柔雪夜。点树下起雪暴，点树前礼盒打开惊喜。", descriptionEn: "Shimmering aurora ribbons, warm lights and soft snow. Click the tree for a snow shower or pop the gifts.", hint: "点树下雪 · 点礼盒有惊喜 · 拖拽 360°", hintEn: "CLICK TREE FOR SNOW · POP GIFTS · DRAG 360°", bg: 0x0c1b27, fog: 0x1d3844, ground: 0x132730, leaf: 0x467a65, leaf2: 0x7ae8d2, accent: 0xf5d59b, kind: "christmas" },
  spring: { label: "春节", labelEn: "SPRING FESTIVAL", eyebrow: "农历新年 · 春", eyebrowEn: "LUNAR NEW YEAR · SPRING", title: ["灯火起时，", "人间正好团圆。"], titleEn: ["A season", "of reunion."], description: "丝绸宫灯随风轻摆、礼花升空绽放。点夜空放烟花，按住蓄力把年味放得更盛。", descriptionEn: "Silk palace lanterns and layered fireworks fill the night. Click the sky to launch shells — hold to charge.", hint: "点夜空放烟花 · 按住蓄力 · 拖拽环绕", hintEn: "CLICK SKY FOR FIREWORKS · HOLD TO CHARGE", bg: 0x241319, fog: 0x512228, ground: 0x24161c, leaf: 0xd84d3e, leaf2: 0xf0b75d, accent: 0xffd58a, kind: "spring", countdown: "spring" },
  lantern: { label: "元宵", labelEn: "LANTERN", eyebrow: "元宵 · 灯火映月", eyebrowEn: "LANTERN FESTIVAL · GLOW", title: ["万盏灯火，", "照见人间的圆。"], titleEn: ["Light finds", "its way home."], description: "一河灯影、半空红灯与温柔金色光晕。点一点水面，让涟漪把灯火揉碎。", descriptionEn: "A river of reflections, suspended lanterns and golden light. Click the water to send ripples.", hint: "点水面漾开涟漪 · 自由拖拽环绕", hintEn: "CLICK WATER TO RIPPLE · DRAG 360°", bg: 0x171d31, fog: 0x303750, ground: 0x151d2b, leaf: 0xe3a44e, leaf2: 0xd95c45, accent: 0xffd88e, kind: "lantern" },
  mayday: { label: "五一", labelEn: "MAY DAY", eyebrow: "五一 · 致敬每一份创造", eyebrowEn: "MAY DAY · MAKE SOMETHING", title: ["每一颗齿轮，", "都记得被认真转动过。"], titleEn: ["Built by", "many hands."], description: "结构、咬合与手艺的动静之美。点一下，让金属齿轮加速飞转。", descriptionEn: "A kinetic study of craft and structure. Click to spin the gears faster.", hint: "点齿轮加速旋转 · 自由拖拽环绕", hintEn: "CLICK TO SPIN GEARS · DRAG 360°", bg: 0x18232a, fog: 0x31433e, ground: 0x1b2a29, leaf: 0xd77b4e, leaf2: 0xe2b66e, accent: 0xb9c7b2, kind: "gears" },
  dragonboat: { label: "端午", labelEn: "DRAGON BOAT", eyebrow: "端午 · 竞渡逐浪", eyebrowEn: "DRAGON BOAT · RIVER LIGHT", title: ["鼓声一起，", "千帆便争先。"], titleEn: ["Move with", "the current."], description: "龙舟起伏于层叠波光，水上荷花灯缓缓环流。点水面起涟漪，点龙舟破浪一跃。", descriptionEn: "A dragon boat glides past floating lotus lanterns. Click the river to disturb it.", hint: "点水面起涟漪 · 点龙舟破浪 · 拖拽环绕", hintEn: "CLICK RIVER TO RIPPLE · CLICK BOAT", bg: 0x10232b, fog: 0x234b52, ground: 0x102b32, leaf: 0xd66c4d, leaf2: 0xe9b36b, accent: 0x9dd3ca, kind: "boat" },
  midautumn: { label: "中秋", labelEn: "MID-AUTUMN", eyebrow: "中秋 · 月满人间", eyebrowEn: "MID-AUTUMN · UNDER ONE MOON", title: ["月到中秋，", "格外明。"], titleEn: ["Under the", "same moon."], description: "明月悬于远山，孔明灯随热气流缓缓升空。点画面洒落一束月光星尘。", descriptionEn: "A luminous moon above rising sky lanterns. Click anywhere to scatter moonlight.", hint: "点画面洒落月光 · 自由拖拽环绕", hintEn: "CLICK TO SCATTER MOONLIGHT · DRAG 360°", bg: 0x151c31, fog: 0x303c58, ground: 0x172033, leaf: 0xe7bd78, leaf2: 0xb4c4d8, accent: 0xffe6b0, kind: "moon" },
  national: { label: "国庆", labelEn: "NATIONAL DAY", eyebrow: "国庆 · 山河远阔", eyebrowEn: "NATIONAL DAY · HORIZON", title: ["山河远阔，", "人间烟火生生不息。"], titleEn: ["A wider", "horizon."], description: "灯火之城、迎风舒展的旗帜与天际线探照光。点夜空放礼花，按住蓄力。", descriptionEn: "A city of light, a waving flag and searchlights. Click the sky for fireworks — hold to charge.", hint: "点夜空放烟花 · 按住蓄力 · 拖拽环绕", hintEn: "CLICK SKY TO LAUNCH · HOLD TO CHARGE", bg: 0x211a25, fog: 0x53323a, ground: 0x241c27, leaf: 0xc94c3f, leaf2: 0xe6aa62, accent: 0xf2d39c, kind: "flag" },
  globe: { label: "地球仪", labelEn: "GLOBE", eyebrow: "鸿枫星球 · 4K 实景物理 3D 地球仪", eyebrowEn: "HONGMAPLE PLANET · 4K PHYSICAL EARTH", title: ["七座城市，", "连成一片星光。"], titleEn: ["Seven cities,", "one shared sky."], description: "4K 山川河流地貌、实时太阳晨昏线与 GPU 微地形浮雕。滚轮/双击可直放大 24× 飞抵具体城市，右键或 Shift 拖拽低空俯瞰。", descriptionEn: "4K relief mountains, rivers and live UTC terminator. Scroll or double-click up to 24× down to any city; right-drag to tilt horizon.", hint: "360° 自由旋转 · 滚轮/双击放大至 24× 城市 · 右键拖拽低空俯瞰 · WASD 漫游 · 点地表探测坐标", hintEn: "SPIN 360° · ZOOM TO 24× CITIES · RIGHT-DRAG TILT · WASD FLY · CLICK SURFACE TO PROBE", bg: 0x050c1a, fog: 0x0d1e3b, ground: 0x050c1a, leaf: 0x74c2ff, leaf2: 0xffc368, accent: 0xe5f0ff, kind: "globe" },
  works: { label: "作品星图", labelEn: "WORKS", eyebrow: "作品 · 14 星双环星图", eyebrowEn: "WORKS · 14-STAR CONSTELLATION", title: ["十四件作品，", "同一片星轨。"], titleEn: ["Fourteen worlds,", "one orbit."], description: "内环 7 颗开源旗舰星体，外环 7 颗在线应用行星。绕星核 360° 自由拖拽，悬停读名，点击看故事。", descriptionEn: "Seven open-source flagships on the inner orbit and seven live web apps outside. Drag 360° freely and click any star.", hint: "360° 自由拖拽旋转 · 滚轮缩放 · 点任意星体或星标打开卡片", hintEn: "DRAG 360° · SCROLL TO ZOOM · CLICK ANY STAR", bg: 0x091326, fog: 0x182b4a, ground: 0x0c1626, leaf: 0xa4ccff, leaf2: 0xffc97e, accent: 0xe6f1ff, kind: "works" }
};

const I18N = {
  zh: {
    dock: "世界", auto: "自动", works: "✦ 作品", soundOn: "音效 开", soundOff: "音效 关", langSwitch: "EN",
    pause: "暂停动效", resume: "继续动效", reduced: "开启动效", hintFoot: "自由拖拽 360° · 滚轮缩放 · 点击互动",
    cta: '探索鸿枫官网 <span>↗</span>', prev: "← 上一项", next: "下一项 →", liveDemo: "在线体验", source: "源代码", issues: "反馈与讨论",
    daysUnit: "天", resetView: "重置视角", finale: "✦ 盛大烟花汇演",
    layerDay: "昼夜实景", layerTopo: "山川地貌", layerOrbits: "星轨航线", layerWind: "大气风场",
    globeTilt: "低空俯瞰", globeSolar: "晨昏快进", globeTour: "巡航漫游", globeTourStop: "停止巡航",
    globeOptics: "光效开关", globeFullscreen: "全屏观看", globeExitFs: "退出全屏",
    opticsTitle: "清晰度与光效开关", opticsLighting: "光照模式", opticsLayers: "元素独立开关",
    opticsPresets: "一键洁净方案", opticsJump: "高清直达地标",
    lightDaynight: "昼夜实景", lightDaylight: "纯白昼高清", lightNight: "纯夜场灯光",
    optLights: "城市灯光", optClouds: "大气云层", optAtmo: "光晕星云",
    optOrbits: "星轨航线", optLabels: "地名标牌", optBorders: "国界经纬",
    presetCleanHd: "纯净高清", presetNightGlow: "星夜灯火", presetBalanced: "恢复默认",
    probeZoom: "✦ 拉近至此点", probeWork: "查看作品卡片 ↗",
    lodGlobal: "全球", lodTerrain: "山川", lodRegion: "流域", lodCity: "城市特写",
    status: (label, calls) => `3D 实时渲染 · ${label} · ${calls} 次绘制`,
    title: "鸿枫 HongMaple · 四季 3D 交互世界", bootSub: "正在点亮 3D 世界…", bootFail: "3D 未能启动 · 可查看精简画面",
    fallback: "当前浏览器未能启动 3D 渲染器（WebGL），已切换到精简画面模式。",
    closeCard: "关闭作品卡片", prevAria: "上一个作品", nextAria: "下一个作品", motionAria: "暂停或继续动效",
    voice: "语音导览", voiceOnAir: "播报中", voicePaused: "已暂停", voiceTitle: "听鸿枫讲一讲",
    voiceKicker: "VOICE GUIDE · 语音导览", voiceReady: "准备就绪 · 选择章节或播放全部",
    voiceIntro: "2026 年度总结 · 2027 年展望 · 做过的项目与作用", voicePlayAll: "▶ 播放全部",
    voicePause: "暂停播报", voiceResume: "继续播放", voiceStop: "停止", voiceSelect: "音色",
    voiceAutoOpt: "自动推荐 · 神经网络自然电台女声", voiceOpenCue: "查看卡片 ↗",
    voiceNote: "神经网络自然人声 · MapleSky 同款电台母带链 · 播报到项目自动联动 3D",
    voiceNoSupport: "当前浏览器不支持语音播报，请使用 Chrome、Edge 或 Safari 打开。",
    voiceError: "语音播报暂时受限，请点击重试或切换音色。",
    voiceCount: (i, total) => `第 ${i} / ${total} 段`
  },
  en: {
    dock: "WORLDS", auto: "AUTO", works: "✦ WORKS", soundOn: "SOUND ON", soundOff: "SOUND OFF", langSwitch: "中文",
    pause: "PAUSE MOTION", resume: "RESUME MOTION", reduced: "ENABLE MOTION", hintFoot: "DRAG 360° · SCROLL TO ZOOM · CLICK",
    cta: 'EXPLORE HONGMAPLE <span>↗</span>', prev: "← PREV", next: "NEXT →", liveDemo: "Live demo", source: "Source code", issues: "Issues & feedback",
    daysUnit: "DAYS", resetView: "RESET VIEW", finale: "✦ GRAND FINALE",
    layerDay: "DAY / NIGHT", layerTopo: "RELIEF MAP", layerOrbits: "ORBITS", layerWind: "WIND",
    globeTilt: "HORIZON", globeSolar: "SOLAR 24H", globeTour: "FLY TOUR", globeTourStop: "STOP TOUR",
    globeOptics: "OPTICS", globeFullscreen: "FULLSCREEN", globeExitFs: "EXIT FULLSCREEN",
    opticsTitle: "Display & Optics", opticsLighting: "LIGHTING MODE", opticsLayers: "LAYER SWITCHES",
    opticsPresets: "CLEAN PRESETS", opticsJump: "HD LANDMARKS",
    lightDaynight: "Day / Night", lightDaylight: "Daylight HD", lightNight: "Night Lights",
    optLights: "City Lights", optClouds: "Clouds", optAtmo: "Atmosphere",
    optOrbits: "Orbits & Arcs", optLabels: "Labels", optBorders: "Borders & Grid",
    presetCleanHd: "Clean HD", presetNightGlow: "Night Glow", presetBalanced: "Default",
    probeZoom: "✦ ZOOM IN", probeWork: "Open card ↗",
    lodGlobal: "GLOBAL", lodTerrain: "TERRAIN", lodRegion: "REGION", lodCity: "CITY",
    status: (label, calls) => `WEBGL SCENE · ${label} · ${calls} DRAWS`,
    title: "HongMaple · Seasonal Worlds", bootSub: "Lighting up the 3D worlds…", bootFail: "WebGL could not start · reduced mode",
    fallback: "Your browser could not start WebGL. Showing reduced visual mode.",
    closeCard: "Close project card", prevAria: "Previous project", nextAria: "Next project", motionAria: "Pause or resume motion",
    voice: "VOICE", voiceOnAir: "ON AIR", voicePaused: "PAUSED", voiceTitle: "Listen to HongMaple",
    voiceKicker: "VOICE GUIDE · 2026 — 2027", voiceReady: "Ready · pick a chapter or play all",
    voiceIntro: "2026 in review · 2027 outlook · Projects & impact", voicePlayAll: "▶ PLAY ALL",
    voicePause: "PAUSE", voiceResume: "RESUME", voiceStop: "STOP", voiceSelect: "Voice",
    voiceAutoOpt: "Auto · Neural Studio Broadcast", voiceOpenCue: "Open card ↗",
    voiceNote: "Neural studio voice · MapleSky radio mastering chain · syncs with 3D scenes",
    voiceNoSupport: "Speech playback is not supported in this browser. Try Chrome, Edge or Safari.",
    voiceError: "Voice playback is limited — try again or switch voice.",
    voiceCount: (i, total) => `PART ${i} / ${total}`
  }
};

const WORLD_ORDER = ["maple", "globe", "newyear", "christmas", "spring", "lantern", "mayday", "dragonboat", "midautumn", "national"];
const ORDER = [...WORLD_ORDER, "works"];
const FIREWORK_PALETTE = [0xffe7a1, 0xffb356, 0xff6b57, 0xfff4e2, 0x8ad8ff, 0xcda4ff, 0x7ef5ce, 0xff8ec6].map(c => new THREE.Color(c));
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const L = () => I18N[lang];
let lang = "zh";

function copyOf(t) {
  return lang === "en"
    ? { label: t.labelEn, eyebrow: t.eyebrowEn, title: t.titleEn, description: t.descriptionEn, hint: t.hintEn }
    : { label: t.label, eyebrow: t.eyebrow, title: t.title, description: t.description, hint: t.hint };
}

/* ---------------- globals ---------------- */
let renderer, scene, camera, clock, root, fxLayer, sky, starField, raf = 0, paused = false, active = "maple", auto = true, lastFrame = 0;
let glowTexture = null, leafTexture = null, fireworksTexture = null, ringTexture = null, beamTexture = null, sheenTexture = null, groundFadeTexture = null;
let beamGroup = null, sheenMesh = null, diorama = null, globeState = null, worksPivot = null, worksCore = null;
let particles = null, particleVel = null, particleKind = "dust";
let sparkFx = null, fireworksSystem = null, trailFx = null;
let waterSystem = null, flagSystem = null, treeState = null, gearsState = null, treeAnchor = null, leafBurst = null;
let voice = null, voicePanelOpen = false, voicePanelTimer = 0, prevVoiceStatus = "idle", activeCueWorkId = "";
let hoveredWork = null, userTone = 0, flagBoost = 0, sceneBooted = false, lastPointer = null;
let finaleTimers = [], cityLabelEls = [], geoLabelEls = [], minorCityEls = [], workLabelEls = [];
let activeProbe = null, globeFullscreen = false, opticsPanelOpen = false, opticsPanelTimer = 0;

const burstLights = [], shocks = [], ripples = [], flashes = [];
const targets = [], spinTargets = [], driftTargets = [], fallingLeaves = [];
const pickables = [], workPickables = [], workNodes = [], giftPickables = [], giftPops = [];
const wind = { x: 0, z: 0 };
const mouseTarget = new THREE.Vector2(), cursor = { x: 0, y: 0, seen: false };
const hold = { active: false, t0: 0 };
const raycaster = new THREE.Raycaster();
const trailPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1.5);
const clickPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1.5);
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
const orbit = { yaw: 0, pitch: 0, dist: 0, tYaw: 0, tPitch: 0, tDist: 0, vYaw: 0, vPitch: 0, dragging: false, tiltDrag: false, pointers: new Map(), pinchStart: 0, moved: 0, baseDist: 16.4, downButton: 0, downLabelWorkId: "", downMinorCity: null };
const worksRot = { y: 0, x: 0.2, ty: 0, tx: 0.2, vy: 0, vx: 0 };
const springCam = { x: 0, y: 0, vx: 0, vy: 0, recoil: 0 };
const audio = createAudioEngine();

const material = (color, roughness = 0.8, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
function mesh(geo, mat, x, y, z, group = root) { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); group.add(o); return o; }
function bump(key, delta = 1) { document.body.dataset[key] = String(Number(document.body.dataset[key] || 0) + delta); }

function hideBoot() {
  const b = $("boot");
  if (b && !b.classList.contains("done")) { b.classList.add("done"); setTimeout(() => { b.hidden = true; }, 650); }
  document.body.classList.add("scene-ready");
}

function positionCamera() {
  const mobile = innerWidth < 700;
  const lookY = mobile ? 1.85 : 0.9, lookZ = -1, baseY = mobile ? 3.1 : 3.05, baseZ = mobile ? 18 : 16.2;
  if (active === "globe" && globeState) {
    const z = clamp(globeState.zoom || 1, GLOBE_MIN_ZOOM, GLOBE_MAX_ZOOM);
    const rawB = clamp((z - 1.05) / 1.15, 0, 1);
    const zoomBlend = rawB * rawB * (3 - 2 * rawB);
    const fsBlend = globeState.fullscreenBlend || 0;
    const centerBlend = Math.max(zoomBlend, fsBlend);
    const c = globeState.center;
    const tx = THREE.MathUtils.lerp(0, c.x, centerBlend);
    const ty = THREE.MathUtils.lerp(mobile ? 0.55 : lookY, c.y, centerBlend);
    const tz = THREE.MathUtils.lerp(lookZ, c.z, centerBlend);

    // Surface-pivot orbit guarantees camera NEVER clips inside the Earth sphere at any zoom (up to 24x) or horizon tilt!
    // Proof: D^2 = (R + alt*cos(t))^2 + (alt*sin(t))^2 = R^2 + 2*R*alt*cos(t) + alt^2 > R^2 for all t in [0, pi/2], alt > 0.
    const fsDistScale = THREE.MathUtils.lerp(1.0, mobile ? 0.80 : 0.84, fsBlend);
    const surfaceAlt = ((orbit.baseDist * fsDistScale) - globeState.R) / Math.pow(z, 1.18);
    const alt = Math.max(0.30, surfaceAlt);
    const tiltAng = clamp(globeState.camTilt || 0, 0, 0.95);
    const breathScale = Math.max(0.025, 1 - centerBlend * 0.95);

    const baseOffY = (baseY - lookY) * (1 - centerBlend);
    const camZ = tz + globeState.R + alt * Math.cos(tiltAng);
    const camY = ty + baseOffY - alt * Math.sin(tiltAng);
    const horizonLookLift = Math.sin(tiltAng) * Math.min(globeState.R * 0.38, alt * 0.95 + globeState.R * 0.14);

    camera.position.set(
      tx + springCam.x * breathScale,
      camY + springCam.y * breathScale,
      camZ
    );
    camera.lookAt(tx, ty + horizonLookLift, tz + globeState.R * centerBlend * 0.78);

    document.body.classList.toggle("globe-deep-zoom", z > 1.72);
    const readout = $("globe-zoom-readout");
    if (readout) {
      const ui = L();
      const tier = z >= 6.5 ? ui.lodCity : z >= 3.4 ? ui.lodRegion : z >= 1.75 ? ui.lodTerrain : ui.lodGlobal;
      const altKm = getGlobeAltitudeKm(z);
      readout.textContent = z >= 2.2 ? `${z.toFixed(1)}× · ${tier} · ${altKm}km` : `${z.toFixed(1)}× · ${tier}`;
    }
    return;
  }
  document.body.classList.remove("globe-deep-zoom");
  const k = orbit.dist / orbit.baseDist;
  camera.position.set(springCam.x, lookY + (baseY - lookY) * k + springCam.y, lookZ + (baseZ - lookZ) * k);
  camera.lookAt(0, lookY, lookZ);
}

function renderOnce() {
  if (!renderer || !scene || !camera) return;
  if (active === "globe" && globeState) {
    globeState.rotY = globeState.tRotY; globeState.rotX = globeState.tRotX;
    globeState.zoom = globeState.tZoom; globeState.camTilt = globeState.tCamTilt;
    globeState.fullscreenBlend = globeFullscreen ? 1 : 0;
    globeState.center.set(
      THREE.MathUtils.lerp(globeState.baseCenter.x, 0, globeState.fullscreenBlend),
      THREE.MathUtils.lerp(globeState.baseCenter.y, 0.08, globeState.fullscreenBlend),
      globeState.baseCenter.z
    );
    globeState.group.position.copy(globeState.center);
    globeState.spin.rotation.y = globeState.rotY; globeState.tilt.rotation.x = globeState.rotX;
    globeState.earthMat.uniforms.uZoom.value = globeState.zoom;
    refreshGlobeDetailTile(globeState, true);
    document.body.dataset.globeZoom = globeState.zoom.toFixed(2);
  } else if (active === "works" && worksPivot) {
    worksRot.y = worksRot.ty; worksRot.x = worksRot.tx;
    worksPivot.rotation.y = worksRot.y; worksPivot.rotation.x = worksRot.x;
  } else if (root) {
    orbit.yaw = orbit.tYaw; orbit.pitch = orbit.tPitch; orbit.dist = orbit.tDist;
    root.rotation.y = orbit.yaw; root.rotation.x = orbit.pitch;
  }
  positionCamera();
  updateOverlayLabels();
  renderer.render(scene, camera);
  document.body.dataset.drawCalls = String(renderer.info.render.calls);
}

/* ---------------- procedural textures ---------------- */
function makeRadialCanvas(size, stops) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const ctx = c.getContext("2d"), g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => g.addColorStop(o, col));
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  return tex;
}

const createGlowTexture = () => makeRadialCanvas(64, [[0, "rgba(255,255,255,1)"], [0.28, "rgba(255,255,255,0.68)"], [0.62, "rgba(255,255,255,0.16)"], [1, "rgba(255,255,255,0)"]]);
const createSparkTexture = () => makeRadialCanvas(64, [[0, "rgba(255,255,255,1)"], [0.2, "rgba(255,252,238,0.98)"], [0.5, "rgba(255,225,168,0.55)"], [0.8, "rgba(255,180,100,0.14)"], [1, "rgba(255,180,100,0)"]]);
const createRingTexture = () => makeRadialCanvas(256, [[0, "rgba(255,255,255,0)"], [0.5, "rgba(255,255,255,0)"], [0.68, "rgba(255,255,255,0.32)"], [0.78, "rgba(255,255,255,0.72)"], [0.87, "rgba(255,255,255,0.24)"], [1, "rgba(255,255,255,0)"]]);
const createSheenTexture = () => makeRadialCanvas(256, [[0, "rgba(255,255,255,0.58)"], [0.35, "rgba(255,255,255,0.22)"], [0.72, "rgba(255,255,255,0.06)"], [1, "rgba(255,255,255,0)"]]);
const createGroundFadeTexture = () => makeRadialCanvas(256, [[0, "rgba(255,255,255,1)"], [0.36, "rgba(255,255,255,0.92)"], [0.68, "rgba(255,255,255,0.34)"], [1, "rgba(0,0,0,0)"]]);

function createBeamTexture() {
  const w = 64, h = 256, c = document.createElement("canvas"); c.width = w; c.height = h;
  const ctx = c.getContext("2d"), g = ctx.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.14, "rgba(255,255,255,0.68)");
  g.addColorStop(0.55, "rgba(255,255,255,0.24)"); g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const side = ctx.createLinearGradient(0, 0, w, 0);
  side.addColorStop(0, "rgba(0,0,0,1)"); side.addColorStop(0.5, "rgba(0,0,0,0)"); side.addColorStop(1, "rgba(0,0,0,1)");
  ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = side; ctx.fillRect(0, 0, w, h);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.needsUpdate = true;
  return tex;
}

function glowSprite(color, scale, opacity = 0.72) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  s.scale.set(scale, scale, 1);
  return s;
}

/* ---------------- atmosphere ---------------- */
function addLights(t) {
  scene.background = new THREE.Color(t.bg); scene.fog = new THREE.FogExp2(t.fog, t.kind === "works" || t.kind === "globe" ? 0.01 : 0.022);
  root.add(new THREE.HemisphereLight(0xe4eeff, 0x221b2c, 1.48));
  const key = new THREE.DirectionalLight(t.accent, 2.75); key.position.set(-5, 9, 7); root.add(key);
  const rim = new THREE.DirectionalLight(t.leaf, 1.25); rim.position.set(-6.5, 4.5, -6); root.add(rim);
  const fill = new THREE.DirectionalLight(0xa4ccff, 0.65); fill.position.set(5.5, 3.2, 6.2); root.add(fill);
  const glow = new THREE.PointLight(t.leaf, 34, 32); glow.position.set(5, 3, -2); root.add(glow);
  burstLights.length = 0;
  for (let i = 0; i < 4; i++) {
    const p = new THREE.PointLight(0xffd27a, 0, 36, 1.4); p.position.set(0, 3, -2); root.add(p);
    burstLights.push({ light: p, intensity: 0 });
  }
}

function flashBurstLight(point, color = 0xffd27a, power = 1) {
  if (!burstLights.length) return;
  let slot = burstLights[0];
  for (const b of burstLights) if (b.intensity < slot.intensity) slot = b;
  const target = clamp(48 * power, 10, 72);
  if (target <= slot.intensity) return;
  slot.light.color.set(color); slot.light.position.copy(point); slot.light.position.y += 0.4; slot.intensity = target;
}

function addBeams(t) {
  const mobile = innerWidth < 700, colors = [t.leaf, t.accent, t.leaf2];
  const group = new THREE.Group(); root.add(group); beamGroup = group;
  const count = mobile ? 4 : 6;
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ map: beamTexture, color: colors[i % 3], transparent: true, opacity: rand(0.075, 0.14), depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, fog: false });
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(rand(2.8, 4.6) * (mobile ? 0.8 : 1), rand(14, 19)), mat);
    const x = (i - (count - 1) / 2) * rand(2.8, 3.6) + rand(-0.6, 0.6);
    beam.position.set(x, rand(4.2, 6.2), rand(-9.5, -5.8)); beam.rotation.z = rand(-0.32, 0.32);
    beam.userData = { phase: i * 1.3, baseX: x, sway: rand(0.25, 0.55), baseOpacity: mat.opacity, baseTilt: beam.rotation.z };
    group.add(beam);
  }
}

function makeSky(t) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uTop: { value: new THREE.Color(t.bg) }, uHorizon: { value: new THREE.Color(t.fog) }, uGlow: { value: new THREE.Color(t.accent) } },
    vertexShader: "varying vec3 vPos; void main(){ vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: "varying vec3 vPos; uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uGlow; void main(){ float h=normalize(vPos).y; vec3 c=mix(uHorizon,uTop,smoothstep(-0.22,0.45,h)); float band=exp(-pow((h-0.02)*4.2,2.0)); c+=uGlow*band*0.18; gl_FragColor=vec4(c,1.0); }"
  });
  sky = new THREE.Mesh(new THREE.SphereGeometry(72, 32, 20), mat); sky.renderOrder = -10; root.add(sky);
}

function addStars(t) {
  const count = 260, pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU, e = Math.random() * 0.8 + 0.04, r = 56;
    pos[i * 3] = Math.cos(a) * Math.cos(e) * r; pos[i * 3 + 1] = Math.sin(e) * r; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  starField = new THREE.Points(geo, new THREE.PointsMaterial({ color: t.accent, size: 1.2, map: glowTexture, transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false, sizeAttenuation: true }));
  starField.frustumCulled = false; root.add(starField);
}

function makeGround(t) {
  mesh(new THREE.PlaneGeometry(76, 76), material(t.ground, 0.94, 0, { transparent: true, alphaMap: groundFadeTexture, depthWrite: false }), 0, -1.45, 0).rotation.x = -Math.PI / 2;
  const haze = glowSprite(t.leaf, 1, 0.16); haze.scale.set(48, 15, 1); haze.position.set(0, 0.6, -14); root.add(haze);
  sheenMesh = new THREE.Mesh(new THREE.PlaneGeometry(38, 24), new THREE.MeshBasicMaterial({ map: sheenTexture, color: t.accent, transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sheenMesh.rotation.x = -Math.PI / 2; sheenMesh.position.set(0, -1.43, -1.4); root.add(sheenMesh);
  addBeams(t);
}

function makeParticles(t, kind) {
  particleKind = kind;
  const count = kind === "snow" ? 230 : kind === "fireworks" ? 64 : kind === "spray" ? 72 : kind === "petal" ? 84 : 136;
  const pos = new Float32Array(count * 3); particleVel = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = rand(-12, 12); pos[i * 3 + 1] = rand(-2, 9); pos[i * 3 + 2] = rand(-9, 3);
    particleVel[i * 3] = rand(-0.22, 0.22);
    particleVel[i * 3 + 1] = kind === "snow" ? -rand(0.3, 0.72) : kind === "petal" ? -rand(0.18, 0.4) : kind === "spray" ? rand(0.12, 0.4) : rand(0.06, 0.24);
    particleVel[i * 3 + 2] = rand(-0.12, 0.12);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  particles = new THREE.Points(geo, new THREE.PointsMaterial({ color: kind === "petal" ? 0xf3c26d : t.accent, size: kind === "snow" ? 0.36 : 0.26, map: glowTexture, transparent: true, opacity: kind === "snow" ? 0.94 : 0.7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true }));
  particles.frustumCulled = false; root.add(particles);
}

/* ---------------- vivid cinema fireworks with dual-layer glow & velocity trails ---------------- */
function initSparkFx() {
  fireworksTexture = createSparkTexture();
  const capacity = MAX_SPARK_CAPACITY, pool = createSparkPool(capacity);
  const geometry = new THREE.BufferGeometry(), positions = new Float32Array(capacity * 3), colors = new Float32Array(capacity * 3);
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const sparkPoints = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xffffff, size: 0.48, map: fireworksTexture, vertexColors: true,
    transparent: true, opacity: 1.0, alphaTest: 0.004, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false
  }));
  sparkPoints.frustumCulled = false; fxLayer.add(sparkPoints);

  // Volumetric soft bloom halo around sparks so shells read richly on both GPU and software renderers
  const sparkHalo = new THREE.Points(geometry, new THREE.PointsMaterial({
    color: 0xffffff, size: 1.25, map: glowTexture, vertexColors: true,
    transparent: true, opacity: 0.34, alphaTest: 0.004, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: true
  }));
  sparkHalo.frustumCulled = false; fxLayer.add(sparkHalo);

  // Velocity-stretched glowing trail segments behind every spark so shells look unmistakable
  const lineGeo = new THREE.BufferGeometry(), linePos = new Float32Array(capacity * 6), lineCol = new Float32Array(capacity * 6);
  lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
  lineGeo.setAttribute("color", new THREE.BufferAttribute(lineCol, 3));
  const sparkLines = new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, opacity: 0.96, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false
  }));
  sparkLines.frustumCulled = false; fxLayer.add(sparkLines);

  sparkFx = { pool, geometry, positions, colors, lineGeo, linePos, lineCol, points: sparkPoints, halo: sparkHalo, lines: sparkLines, palette: FIREWORK_PALETTE };
}

function initTrail() {
  const MAX = 96, geo = new THREE.BufferGeometry();
  const pos = new Float32Array(MAX * 3).fill(-100), col = new Float32Array(MAX * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.38, map: fireworksTexture, vertexColors: true, transparent: true, opacity: 0.94, alphaTest: 0.004, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false }));
  pts.frustumCulled = false; fxLayer.add(pts);
  trailFx = { geo, pos, col, items: Array.from({ length: MAX }, () => ({ life: 0, age: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 })), cursor: 0 };
}

function initFireworks() {
  const rocketCount = 7, trailSteps = 12;
  const rGeo = new THREE.BufferGeometry(); rGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(rocketCount * 3), 3));
  const rPts = new THREE.Points(rGeo, new THREE.PointsMaterial({ color: 0xfff3cf, size: 0.52, map: fireworksTexture, transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  rPts.frustumCulled = false; fxLayer.add(rPts);
  const tGeo = new THREE.BufferGeometry();
  tGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(rocketCount * trailSteps * 3), 3));
  tGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(rocketCount * trailSteps * 3), 3));
  const tPts = new THREE.Points(tGeo, new THREE.PointsMaterial({ size: 0.3, map: fireworksTexture, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  tPts.frustumCulled = false; fxLayer.add(tPts);
  document.body.dataset.fireworkBursts = "0";
  fireworksSystem = {
    pool: sparkFx.pool, rocketGeometry: rGeo, trailGeometry: tGeo, bursts: 0,
    rockets: Array.from({ length: rocketCount }, () => ({ active: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, shell: "chrysanthemum", tone: 0 })),
    trailSteps, spawnIn: 0.35
  };
  // Instant staggered opening bouquet so visitors see vibrant 3D fireworks within 120ms (zero dark wait)
  const mobile = innerWidth < 700;
  const opening = [
    { ms: 90, x: mobile ? 0.6 : 2.6, y: mobile ? 4.3 : 4.2, z: -2.4, shell: "chrysanthemum", tone: 0, p: 1.35 },
    { ms: 460, x: mobile ? -1.4 : 5.4, y: mobile ? 3.5 : 4.7, z: -3.2, shell: "willow", tone: 1, p: 1.4 },
    { ms: 880, x: mobile ? 1.8 : -0.4, y: mobile ? 4.9 : 3.9, z: -2.8, shell: "ring", tone: 4, p: 1.3 }
  ];
  opening.forEach(item => {
    finaleTimers.push(setTimeout(() => {
      if (!sparkFx || !isFireworkWorld()) return;
      detonateAt(new THREE.Vector3(item.x, item.y, item.z), 210, item.tone, item.p, item.shell);
    }, item.ms));
  });
}

function launchShell(x = rand(-3.5, 7.2), z = rand(-4.6, -1.8), power = 1, shellName = null) {
  const s = fireworksSystem; if (!s) return false;
  const r = s.rockets.find(item => !item.active); if (!r) return false;
  r.active = true; r.x = x; r.y = -1.25; r.z = z;
  r.vx = rand(-0.32, 0.32); r.vy = 5.55 + rand(0.25, 1.35) * Math.min(1.3, power); r.vz = rand(-0.12, 0.12);
  r.shell = shellName || SHELL_TYPES[Math.floor(Math.random() * SHELL_TYPES.length)];
  r.tone = userTone++ % FIREWORK_PALETTE.length;
  audio.rocket(clamp(r.x / 8, -0.9, 0.9));
  return true;
}

function detonateAt(point, count, toneIndex, power = 1, shell = null) {
  const tint = FIREWORK_PALETTE[toneIndex % FIREWORK_PALETTE.length];
  spawnBurst(sparkFx.pool, [point.x, point.y, point.z], count, Math.random, { shell, scale: 1.0 + power * 0.4, tone: toneIndex });
  if (power >= 1.45) spawnBurst(sparkFx.pool, [point.x, point.y + 0.18, point.z], Math.round(count * 0.45), Math.random, { shell: "ring", scale: 0.85 + power * 0.3, tone: (toneIndex + 2) % 8 });
  spawnFlash(point, tint.getHex(), 5.8 + power * 1.8);
  triggerDioramaShock(diorama, point, power);
  springCam.recoil = Math.min(0.24, springCam.recoil + 0.08 * power);
  if (fireworksSystem) { fireworksSystem.bursts += 1; document.body.dataset.fireworkBursts = String(fireworksSystem.bursts); }
  audio.explosion(clamp(point.x / 8, -0.9, 0.9), { size: 0.88 + power * 0.28, kind: toneIndex });
}

function triggerGrandFinale() {
  clearFinale();
  if (!isFireworkWorld()) { setScene("newyear"); }
  audio.unlock();
  const plan = [
    { ms: 0, x: 1.8, y: 3.8, shell: "chrysanthemum", tone: 0, p: 1.35 },
    { ms: 260, x: 5.0, y: 4.4, shell: "willow", tone: 1, p: 1.45 },
    { ms: 540, x: -1.4, y: 4.0, shell: "ring", tone: 4, p: 1.35 },
    { ms: 840, x: 3.4, y: 4.7, shell: "palm", tone: 2, p: 1.5 },
    { ms: 1180, x: 6.2, y: 3.9, shell: "crossette", tone: 5, p: 1.4 },
    { ms: 1520, x: 0.4, y: 4.4, shell: "peony", tone: 6, p: 1.45 },
    { ms: 1900, x: 3.4, y: 4.9, shell: "willow", tone: 0, p: 1.8 }
  ];
  bump("finales");
  plan.forEach(item => {
    finaleTimers.push(setTimeout(() => {
      if (!sparkFx || !isFireworkWorld()) return;
      detonateAt(new THREE.Vector3(item.x, item.y, rand(-3.6, -1.6)), 230, item.tone, item.p, item.shell);
      bump("userBursts");
    }, item.ms));
  });
}

function clearFinale() { finaleTimers.forEach(id => clearTimeout(id)); finaleTimers = []; }

function updateFireworks(dt) {
  const s = fireworksSystem; if (!s) return;
  s.spawnIn -= dt;
  if (s.spawnIn <= 0) { launchShell(); s.spawnIn = 0.58 + Math.random() * 0.55; }
  const gravity = 2.5, rAttr = s.rocketGeometry.attributes.position, tPos = s.trailGeometry.attributes.position, tCol = s.trailGeometry.attributes.color;
  const steps = s.trailSteps;
  for (let i = 0; i < s.rockets.length; i++) {
    const r = s.rockets[i];
    if (r.active) {
      r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; r.vy -= gravity * dt;
      if (r.vy <= 0) {
        detonateAt(tmpV.set(r.x, r.y, r.z), 208 + Math.floor(Math.random() * 64), r.tone, 1.05 + Math.random() * 0.35, r.shell);
        r.active = false;
      }
    }
    if (r.active) {
      rAttr.setXYZ(i, r.x, r.y, r.z);
      for (let k = 0; k < steps; k++) {
        const age = k * 0.04, fade = 1 - k / steps, idx = i * steps + k;
        tPos.setXYZ(idx, r.x - r.vx * age, r.y - r.vy * age + 0.5 * gravity * age * age, r.z - r.vz * age);
        tCol.setXYZ(idx, fade, fade * 0.8, fade * 0.45);
      }
    } else {
      rAttr.setXYZ(i, 0, -100, 0);
      for (let k = 0; k < steps; k++) { const idx = i * steps + k; tPos.setXYZ(idx, 0, -100, 0); tCol.setXYZ(idx, 0, 0, 0); }
    }
  }
  rAttr.needsUpdate = true; tPos.needsUpdate = true; tCol.needsUpdate = true;
}

function updateSparkFx(dt, time) {
  if (!sparkFx) return;
  const { pool, geometry, positions, colors, lineGeo, linePos, lineCol, palette } = sparkFx;
  stepSparkPool(pool, dt, 1.85);
  for (let i = 0; i < pool.capacity; i++) {
    const p = i * 3, l = i * 6;
    if (pool.age[i] >= pool.lifetime[i]) {
      positions[p + 1] = -100; colors[p] = colors[p + 1] = colors[p + 2] = 0;
      linePos[l + 1] = linePos[l + 4] = -100;
      lineCol[l] = lineCol[l + 1] = lineCol[l + 2] = lineCol[l + 3] = lineCol[l + 4] = lineCol[l + 5] = 0;
      continue;
    }
    const tint = palette[pool.tone[i] % palette.length], fade = sparkFade(pool, i, time);
    const x = pool.positions[p], y = pool.positions[p + 1], z = pool.positions[p + 2];
    const tx = x - pool.velocities[p] * 0.185, ty = y - pool.velocities[p + 1] * 0.185, tz = z - pool.velocities[p + 2] * 0.185;
    positions[p] = x; positions[p + 1] = y; positions[p + 2] = z;
    colors[p] = tint.r * fade; colors[p + 1] = tint.g * fade; colors[p + 2] = tint.b * fade;
    linePos[l] = tx; linePos[l + 1] = ty; linePos[l + 2] = tz;
    linePos[l + 3] = x; linePos[l + 4] = y; linePos[l + 5] = z;
    lineCol[l] = tint.r * fade * 0.08; lineCol[l + 1] = tint.g * fade * 0.08; lineCol[l + 2] = tint.b * fade * 0.08;
    lineCol[l + 3] = tint.r * fade; lineCol[l + 4] = tint.g * fade; lineCol[l + 5] = tint.b * fade;
  }
  geometry.attributes.position.needsUpdate = true; geometry.attributes.color.needsUpdate = true;
  lineGeo.attributes.position.needsUpdate = true; lineGeo.attributes.color.needsUpdate = true;
}

function spawnFlash(point, color, scale = 4) {
  let flash = flashes.find(f => f.life <= 0);
  if (!flash) {
    if (flashes.length >= 14) return;
    const sprite = glowSprite(color, scale, 0.95); fxLayer.add(sprite);
    flash = { sprite, life: 0, maxLife: 1 }; flashes.push(flash);
  }
  flash.sprite.position.copy(point); flash.sprite.material.color.set(color); flash.sprite.material.toneMapped = true; flash.sprite.visible = true;
  flash.maxLife = 0.4; flash.life = 0.4; flash.scale = scale * 0.82; flash.sprite.scale.setScalar(flash.scale);
  flashBurstLight(point, color, 0.28 + scale * 0.12);
  if (scale >= 2.4) spawnShock(point, color, scale * 0.34);
}

function spawnShock(point, color = 0xffe7a1, scale = 1) {
  if (!ringTexture) return;
  let shock = shocks.find(s => s.life <= 0);
  if (!shock) {
    if (shocks.length >= 10) return;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTexture, color, transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: true }));
    sprite.frustumCulled = false; fxLayer.add(sprite); shock = { sprite, life: 0, maxLife: 0.72, scale: 1 }; shocks.push(shock);
  }
  shock.sprite.position.copy(point); shock.sprite.material.color.set(color); shock.sprite.visible = true;
  shock.maxLife = 0.72; shock.life = 0.72; shock.scale = scale; shock.sprite.scale.setScalar(scale * 0.5); shock.sprite.material.opacity = 0.38;
}

function spawnRipple(point, color = 0xbfe6e0) {
  let ripple = ripples.find(r => r.life <= 0);
  if (!ripple) {
    if (ripples.length >= 6) return;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 56), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; fxLayer.add(ring); ripple = { ring, life: 0, maxLife: 1 }; ripples.push(ripple);
  }
  ripple.ring.position.set(point.x, -1.16, point.z); ripple.ring.material.color.set(color); ripple.ring.visible = true;
  ripple.maxLife = 1.2; ripple.life = 1.2; ripple.ring.scale.setScalar(0.6);
  audio.ripple(clamp(point.x / 8, -0.9, 0.9));
}

function spawnLeafBurst(t, origin, count = 24) {
  if (!leafBurst) return;
  const center = origin ? origin.clone() : new THREE.Vector3();
  if (!origin && treeState) { center.set(rand(-2.4, 2.4), rand(3.1, 5.4), rand(-1.6, 1.2) - 0.6); treeState.group.localToWorld(center); }
  for (let i = 0; i < count; i++) {
    const it = leafBurst.items[leafBurst.cursor]; leafBurst.cursor = (leafBurst.cursor + 1) % leafBurst.items.length;
    it.active = true; it.life = rand(1.9, 3.1); it.mesh.visible = true;
    it.mesh.material.color.set(Math.random() > 0.45 ? t.leaf : t.leaf2); it.mesh.material.opacity = 1;
    it.mesh.position.set(center.x + rand(-0.5, 0.5), center.y + rand(-0.4, 0.4), center.z + rand(-0.3, 0.3));
    it.mesh.scale.setScalar(rand(0.28, 0.52) * (innerWidth < 700 ? 0.8 : 1));
    it.vel.set(rand(-2.1, 2.1), rand(0.6, 2.6), rand(-1.2, 1.2)); it.spin.set(rand(-3, 3), rand(-3, 3), rand(-2, 2));
  }
}

function shakeTree() {
  if (!treeState) return;
  treeState.shake = 1;
  if (treeState.kind === "maple") { spawnLeafBurst(THEMES.maple); bump("leafBursts"); audio.leafShake(); }
  else {
    treeState.group.getWorldPosition(tmpV); tmpV.y += 3.1;
    spawnBurst(sparkFx.pool, [tmpV.x, tmpV.y, tmpV.z], 130, Math.random, { shell: "peony", tone: 4 });
    spawnFlash(tmpV, 0xdff1ff, 5.6); bump("snowBursts"); audio.snowShower();
  }
}

function popGift(gift) {
  const world = new THREE.Vector3(); gift.getWorldPosition(world); world.y += 0.35;
  giftPops.push({ obj: gift, life: 0.62 });
  spawnBurst(sparkFx.pool, [world.x, world.y, world.z], 90, Math.random, { shell: "chrysanthemum", tone: 0 });
  spawnFlash(world, 0xffd58a, 3.6); audio.chime(); bump("giftOpens");
}

function emitTrail(clientX, clientY) {
  if (!trailFx) return;
  const now = performance.now(); if (now - (emitTrail.last || 0) < 26) return; emitTrail.last = now;
  raycaster.setFromCamera(ndcFrom(clientX, clientY), camera);
  if (!raycaster.ray.intersectPlane(trailPlane, tmpV)) return;
  for (let n = 0; n < 2; n++) {
    const it = trailFx.items[trailFx.cursor]; trailFx.cursor = (trailFx.cursor + 1) % trailFx.items.length;
    it.life = 0.85 + Math.random() * 0.35; it.age = 0;
    it.x = tmpV.x + rand(-0.12, 0.12); it.y = tmpV.y + rand(-0.12, 0.12); it.z = tmpV.z;
    it.vx = rand(-0.16, 0.16); it.vy = rand(0.12, 0.5); it.vz = rand(-0.08, 0.08);
  }
}

/* ---------------- 14-star 3D tilted armillary works constellation ---------------- */
function addWorks(t) {
  const mobile = innerWidth < 700;
  worksPivot = new THREE.Group();
  worksPivot.position.set(mobile ? 0 : 2.2, mobile ? 0.25 : 0.45, -0.55);
  root.add(worksPivot);
  worksRot.y = 0; worksRot.ty = 0; worksRot.x = 0.18; worksRot.tx = 0.18; worksRot.vy = 0; worksRot.vx = 0;

  // Radiant core + outer astrolabe nebula glow
  worksCore = mesh(new THREE.IcosahedronGeometry(mobile ? 0.42 : 0.52, 1), new THREE.MeshStandardMaterial({ color: 0xfff8eb, emissive: t.leaf2, emissiveIntensity: 1.75, roughness: 0.14, metalness: 0.5 }), 0, 0, 0, worksPivot);
  const coreCage = mesh(new THREE.TorusGeometry(mobile ? 0.72 : 0.9, 0.018, 8, 64), new THREE.MeshBasicMaterial({ color: t.accent, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0, worksPivot);
  coreCage.rotation.x = Math.PI / 3;
  worksPivot.add(glowSprite(t.leaf2, mobile ? 4.2 : 5.6, 0.78));
  worksPivot.add(glowSprite(t.leaf, mobile ? 9.0 : 13.5, 0.22));

  // Two counter-tilted 3D orbital planes so the 14 stars fill real 3D space instead of a flat band
  const innerGroup = new THREE.Group();
  innerGroup.rotation.set(0.46, 0, -0.24);
  worksPivot.add(innerGroup);
  const outerGroup = new THREE.Group();
  outerGroup.rotation.set(-0.42, 0.34, 0.28);
  worksPivot.add(outerGroup);

  const innerR = mobile ? 2.25 : 3.35;
  const outerR = mobile ? 3.35 : 4.95;

  const r1 = mesh(new THREE.TorusGeometry(innerR, 0.022, 8, 128), new THREE.MeshBasicMaterial({ color: t.leaf, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0, innerGroup);
  r1.rotation.x = Math.PI / 2;
  const r2 = mesh(new THREE.TorusGeometry(outerR, 0.018, 8, 144), new THREE.MeshBasicMaterial({ color: t.leaf2, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0, outerGroup);
  r2.rotation.x = Math.PI / 2;
  // Subtle meridian ring for 3D gyroscope depth cue
  const r3 = mesh(new THREE.TorusGeometry(innerR * 0.72, 0.012, 8, 96), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0, worksPivot);
  r3.rotation.y = Math.PI / 4;

  const placeRing = (items, holder, radius, yWave, isOuter) => {
    items.forEach((w, i) => {
      const a = (i / items.length) * TAU + (isOuter ? 0.38 : 0.22);
      const base = new THREE.Vector3(Math.cos(a) * radius, Math.sin(a * 2) * yWave, Math.sin(a) * radius);
      const node = new THREE.Group(); node.position.copy(base); holder.add(node);
      const glow = glowSprite(w.accent, isOuter ? (mobile ? 1.15 : 1.55) : (mobile ? 1.55 : 2.15), isOuter ? 0.56 : 0.72); node.add(glow);
      const emblem = createEmblem(w.emblem, w.accent);
      emblem.scale.setScalar(isOuter ? (mobile ? 0.52 : 0.68) : (mobile ? 0.68 : 0.92));
      node.add(emblem);
      const hit = new THREE.Mesh(new THREE.SphereGeometry(isOuter ? 0.92 : 1.2, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.userData.workId = w.id; node.add(hit);
      const ring = mesh(new THREE.TorusGeometry(isOuter ? 0.58 : 0.84, 0.02, 8, 56), new THREE.MeshBasicMaterial({ color: w.accent, transparent: true, opacity: 0.74, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0, 0, node);
      ring.rotation.x = Math.PI / 2 + (i % 2 ? 0.32 : -0.32);
      holder.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), base.clone()]), new THREE.LineBasicMaterial({ color: w.accent, transparent: true, opacity: isOuter ? 0.22 : 0.36, blending: THREE.AdditiveBlending, depthWrite: false })));
      workNodes.push({ id: w.id, work: w, group: node, holder, core: emblem.userData.core, hit, glow, ring, base, phase: i * 0.9 + (isOuter ? 1.5 : 0), hover: 0, angle: a, isOuter });
      workPickables.push(hit);
    });
  };
  placeRing(WORKS, innerGroup, innerR, mobile ? 0.55 : 0.82, false);
  placeRing(ONLINE_WORKS, outerGroup, outerR, mobile ? 0.78 : 1.15, true);
}

function focusWorkInStarMap(workId) {
  const node = workNodes.find(n => n.id === workId);
  if (!node || !worksPivot) return false;
  node.group.getWorldPosition(tmpV);
  worksPivot.worldToLocal(tmpV);
  const targetY = Math.atan2(-tmpV.x, tmpV.z);
  let dy = targetY - worksRot.y;
  while (dy > Math.PI) dy -= TAU;
  while (dy < -Math.PI) dy += TAU;
  worksRot.ty = worksRot.y + dy;
  worksRot.vy = 0;
  return true;
}

/* ---------------- projected 3D DOM labels (globe cities + works stars) ---------------- */
function showGlobeProbe(lat, lon, customPlace = null) {
  if (!globeState) return;
  setGlobeProbe(globeState, lat, lon);
  const nearest = findNearestPlace(lat, lon);
  const now = new Date();
  const utcH = now.getUTCHours() + now.getUTCMinutes() / 60 + (globeState.solarOffsetHours || 0);
  const localH = ((utcH + lon / 15) % 24 + 24) % 24;
  const hh = String(Math.floor(localH)).padStart(2, "0");
  const mm = String(Math.floor((localH % 1) * 60)).padStart(2, "0");
  const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"}`;
  const lonStr = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? "E" : "W"}`;
  const zh = lang === "zh";
  const placeTitle = customPlace
    ? (zh ? customPlace.name : customPlace.nameEn)
    : (nearest && nearest.km <= 320
      ? (zh ? `${nearest.name}${nearest.region ? ` · ${nearest.region}` : ""}` : `${nearest.nameEn}`)
      : (zh ? "地表坐标探测" : "Surface Probe"));
  activeProbe = { lat, lon, customPlace, flagshipId: nearest && nearest.km <= 220 ? nearest.flagshipId : "" };
  const box = $("globe-probe"); if (!box) return;
  box.hidden = false;
  if ($("globe-probe-place")) $("globe-probe-place").textContent = placeTitle;
  if ($("globe-probe-coords")) $("globe-probe-coords").textContent = `${latStr} · ${lonStr}`;
  if ($("globe-probe-meta")) {
    const nearTxt = nearest
      ? (zh ? `距 ${nearest.name} 约 ${nearest.km} km` : `${nearest.km} km to ${nearest.nameEn}`)
      : "";
    $("globe-probe-meta").textContent = zh
      ? `地方太阳时 ${hh}:${mm}${nearTxt ? ` · ${nearTxt}` : ""}`
      : `Solar time ${hh}:${mm}${nearTxt ? ` · ${nearTxt}` : ""}`;
  }
  const workBtn = $("globe-probe-work");
  if (workBtn) workBtn.hidden = !activeProbe.flagshipId;
  document.body.dataset.globeProbe = `${lat.toFixed(2)},${lon.toFixed(2)}`;
}

function hideGlobeProbe() {
  activeProbe = null;
  clearGlobeProbe(globeState);
  const box = $("globe-probe"); if (box) box.hidden = true;
  delete document.body.dataset.globeProbe;
}

function openLabelWork(workId) {
  if (!workId) return;
  bump("labelOpens");
  audio.unlock();
  if (active === "globe" && globeState) {
    stopGlobeTour(globeState);
    syncGlobeHudButtons();
    flyGlobeToWork(globeState, workId, Math.max(globeState.tZoom, 3.6));
  } else if (active === "works") focusWorkInStarMap(workId);
  openWorkCard(workId);
}

function focusMinorCity(city) {
  if (!city || !globeState) return;
  audio.unlock(); audio.sonar(0);
  stopGlobeTour(globeState);
  syncGlobeHudButtons();
  flyGlobeToLatLon(globeState, city.lat, city.lon, Math.min(GLOBE_MAX_ZOOM, Math.max(6.4, globeState.tZoom)), 0.22);
  showGlobeProbe(city.lat, city.lon, city);
}

function rebuildOverlayLabels() {
  const box = $("globe-labels"); if (!box) return;
  box.replaceChildren(); cityLabelEls = []; geoLabelEls = []; minorCityEls = []; workLabelEls = [];
  const compact = innerWidth < 700;
  if (active === "globe" && globeState) {
    for (const mk of globeState.markers) {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "globe-city-label";
      btn.dataset.workId = mk.work.id;
      const cityName = lang === "zh" ? mk.m.city : mk.m.cityEn;
      btn.textContent = compact ? cityName : `${cityName} · ${mk.work.name.split(" ")[0]}`;
      btn.addEventListener("click", e => {
        e.stopPropagation();
        if (e.detail !== 0) { e.preventDefault(); return; }
        openLabelWork(mk.work.id);
      });
      box.append(btn);
      cityLabelEls.push({ el: btn, mk });
    }
    // Tier 2 LOD: Geographic mountains, rivers & plateaus
    for (const lm of GEO_LANDMARKS) {
      const span = document.createElement("span");
      span.className = `globe-geo-label ${lm.kind}`;
      span.textContent = lang === "zh" ? lm.text : lm.textEn;
      span.style.opacity = "0";
      box.append(span);
      geoLabelEls.push({ el: span, lm, localPos: globeVec(lm.lat, lm.lon, globeState.R * 1.012) });
    }
    // Tier 3 LOD: 48 world & Chinese cities revealed as user zooms into continents & cities
    for (const c of WORLD_CITIES) {
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = "globe-minor-city";
      btn.dataset.cityName = c.name;
      btn.textContent = lang === "zh" ? c.name : c.nameEn;
      btn.style.opacity = "0"; btn.style.pointerEvents = "none";
      btn.addEventListener("click", e => {
        e.stopPropagation();
        if (e.detail !== 0) { e.preventDefault(); return; }
        focusMinorCity(c);
      });
      box.append(btn);
      minorCityEls.push({ el: btn, city: c, localPos: globeVec(c.lat, c.lon, globeState.R * 1.01) });
    }
  } else if (active === "works" && workNodes.length) {
    for (const node of workNodes) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `work-star-label${node.isOuter ? " outer" : ""}`;
      btn.dataset.workId = node.id;
      const hex = "#" + new THREE.Color(node.work.accent).getHexString();
      const shortName = node.work.name.split(" · ")[0];
      btn.innerHTML = `<i style="background:${hex};color:${hex}"></i><span>${shortName}</span>`;
      btn.addEventListener("click", e => {
        e.stopPropagation();
        if (e.detail !== 0) { e.preventDefault(); return; }
        openLabelWork(node.id);
      });
      box.append(btn);
      workLabelEls.push({ el: btn, node });
    }
  }
}

function layoutCityLabels(items, w, h) {
  if (!items.length) return;
  const mobile = w < 700;
  const minDy = mobile ? 26 : 32;
  const topPad = mobile ? 190 : 104, botPad = mobile ? 195 : 148;
  const leftMin = mobile ? 42 : 470, rightMax = w - (mobile ? 42 : 84);
  const cx = items.reduce((s, it) => s + it.x, 0) / items.length;
  const spread = mobile ? 76 : 168;
  const leftCol = [], rightCol = [];
  for (const it of items) (it.x <= cx ? leftCol : rightCol).push(it);
  const all = [...items].sort((a, b) => a.y - b.y);
  if (Math.abs(leftCol.length - rightCol.length) > 2) {
    leftCol.length = 0; rightCol.length = 0;
    all.forEach((it, idx) => (idx % 2 === 0 ? leftCol : rightCol).push(it));
  }
  const placeCol = (col, dir) => {
    col.sort((a, b) => a.y - b.y);
    const mid = (col.length - 1) / 2;
    const centerY = clamp(col.reduce((s, it) => s + it.y, 0) / Math.max(1, col.length), topPad + 40, h - botPad - 40);
    col.forEach((it, i) => {
      const targetY = clamp(centerY + (i - mid) * minDy * 1.18, topPad, h - botPad);
      it.ly = i > 0 && targetY < col[i - 1].ly + minDy ? col[i - 1].ly + minDy : targetY;
      it.lx = clamp(cx + dir * spread, leftMin, rightMax);
    });
  };
  placeCol(leftCol, -1);
  placeCol(rightCol, 1);
}

function updateOverlayLabels() {
  if (active === "globe" && globeState && cityLabelEls.length) {
    if (!globeState.opts?.labels) {
      for (const it of cityLabelEls) { it.el.style.opacity = "0"; it.el.style.pointerEvents = "none"; }
      for (const it of geoLabelEls) { it.el.style.opacity = "0"; }
      for (const it of minorCityEls) { it.el.style.opacity = "0"; it.el.style.pointerEvents = "none"; }
      return;
    }
    const center = tmpV2; globeState.group.getWorldPosition(center);
    const z = globeState.zoom || 1;
    const pinAnchorBlend = clamp((z - 2.0) / 1.4, 0, 1);
    const occupied = [];
    const visible = [];
    for (const item of cityLabelEls) {
      item.mk.holder.getWorldPosition(tmpV);
      const normal = tmpV.clone().sub(center).normalize();
      const toCam = camera.position.clone().sub(tmpV).normalize();
      if (normal.dot(toCam) <= 0.16) {
        item.el.style.opacity = "0"; item.el.style.pointerEvents = "none"; continue;
      }
      tmpV.project(camera);
      const sx = (tmpV.x * 0.5 + 0.5) * innerWidth, sy = (-tmpV.y * 0.5 + 0.5) * innerHeight;
      if (sx < -60 || sx > innerWidth + 60 || sy < 52 || sy > innerHeight - 96) {
        item.el.style.opacity = "0"; item.el.style.pointerEvents = "none"; continue;
      }
      visible.push({ ...item, x: sx, y: sy, lx: sx, ly: sy - 22 });
    }
    if (pinAnchorBlend < 0.99) layoutCityLabels(visible, innerWidth, innerHeight);
    for (const it of visible) {
      const fx = THREE.MathUtils.lerp(it.lx, it.x, pinAnchorBlend);
      const fy = THREE.MathUtils.lerp(it.ly, it.y - 22, pinAnchorBlend);
      it.el.style.transform = `translate(${fx.toFixed(1)}px,${fy.toFixed(1)}px) translate(-50%,-50%)`;
      it.el.style.opacity = hoveredWork === it.mk.work.id ? "1" : "0.94";
      it.el.style.pointerEvents = "auto";
      occupied.push({ x: fx, y: fy, w: 112, h: 26 });
    }

    // Tier 2 LOD: Geographic landmarks (peaks, rivers, plateaus)
    const isTopo = globeState.layer === "hdtopo";
    for (const item of geoLabelEls) {
      const threshold = isTopo ? Math.max(1.25, item.lm.minZoom - 0.55) : item.lm.minZoom;
      if (z < threshold) { item.el.style.opacity = "0"; continue; }
      tmpV.copy(item.localPos);
      globeState.spin.localToWorld(tmpV);
      const normal = tmpV.clone().sub(center).normalize();
      const toCam = camera.position.clone().sub(tmpV).normalize();
      if (normal.dot(toCam) <= 0.25) { item.el.style.opacity = "0"; continue; }
      tmpV.project(camera);
      const sx = (tmpV.x * 0.5 + 0.5) * innerWidth, sy = (-tmpV.y * 0.5 + 0.5) * innerHeight;
      if (sx < 40 || sx > innerWidth - 40 || sy < 78 || sy > innerHeight - 150) { item.el.style.opacity = "0"; continue; }
      if (occupied.some(o => Math.abs(o.x - sx) < 96 && Math.abs(o.y - sy) < 24)) { item.el.style.opacity = "0"; continue; }
      occupied.push({ x: sx, y: sy, w: 96, h: 22 });
      const alpha = clamp((z - threshold) * 1.4 + 0.35, 0, 0.88);
      item.el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)`;
      item.el.style.opacity = alpha.toFixed(2);
    }

    // Tier 3 LOD: 48 world & Chinese cities (progressive detail up to 12x)
    const maxMinor = innerWidth < 700 ? 12 : 24;
    let shownMinor = 0;
    for (const item of minorCityEls) {
      const threshold = isTopo ? Math.max(1.5, item.city.minZoom - 0.35) : item.city.minZoom;
      if (z < threshold || shownMinor >= maxMinor) {
        item.el.style.opacity = "0"; item.el.style.pointerEvents = "none"; continue;
      }
      tmpV.copy(item.localPos);
      globeState.spin.localToWorld(tmpV);
      const normal = tmpV.clone().sub(center).normalize();
      const toCam = camera.position.clone().sub(tmpV).normalize();
      if (normal.dot(toCam) <= 0.24) {
        item.el.style.opacity = "0"; item.el.style.pointerEvents = "none"; continue;
      }
      tmpV.project(camera);
      const sx = (tmpV.x * 0.5 + 0.5) * innerWidth, sy = (-tmpV.y * 0.5 + 0.5) * innerHeight;
      if (sx < 40 || sx > innerWidth - 40 || sy < 78 || sy > innerHeight - 150) {
        item.el.style.opacity = "0"; item.el.style.pointerEvents = "none"; continue;
      }
      if (occupied.some(o => Math.abs(o.x - sx) < 82 && Math.abs(o.y - sy) < 23)) {
        item.el.style.opacity = "0"; item.el.style.pointerEvents = "none"; continue;
      }
      occupied.push({ x: sx, y: sy, w: 80, h: 22 });
      shownMinor++;
      const alpha = clamp((z - threshold) * 1.3 + 0.45, 0, 0.94);
      item.el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)`;
      item.el.style.opacity = alpha.toFixed(2);
      item.el.style.pointerEvents = "auto";
    }
    return;
  }
  if (active === "works" && worksPivot && workLabelEls.length) {
    const mobile = innerWidth < 700;
    const minX = mobile ? 54 : 440, maxX = innerWidth - (mobile ? 54 : 74);
    const minY = mobile ? 190 : 104, maxY = innerHeight - (mobile ? 190 : 154);
    const placed = [];
    const items = workLabelEls.map(item => {
      item.node.group.getWorldPosition(tmpV);
      const dist = camera.position.distanceTo(tmpV);
      tmpV.project(camera);
      return {
        ...item,
        dist,
        x: clamp((tmpV.x * 0.5 + 0.5) * innerWidth, minX, maxX),
        y: clamp((-tmpV.y * 0.5 + 0.5) * innerHeight + (item.node.isOuter ? 24 : 30), minY, maxY),
        inFront: tmpV.z < 1
      };
    }).sort((a, b) => a.dist - b.dist);

    for (const it of items) {
      if (!it.inFront || (mobile && it.node.isOuter && it.dist > 19.5)) {
        it.el.style.opacity = "0"; it.el.style.pointerEvents = "none"; continue;
      }
      let y = it.y;
      for (const prev of placed) {
        if (Math.abs(prev.x - it.x) < 110 && Math.abs(prev.y - y) < 26) {
          y = prev.y + (y >= prev.y ? 27 : -27);
        }
      }
      y = clamp(y, minY, maxY);
      placed.push({ x: it.x, y });
      const depthAlpha = clamp(1.18 - (it.dist - 12) * 0.06, 0.42, 0.98);
      it.el.style.transform = `translate(${it.x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
      it.el.style.opacity = hoveredWork === it.node.id ? "1" : depthAlpha.toFixed(2);
      it.el.style.zIndex = String(Math.round(30 - it.dist));
      it.el.style.pointerEvents = "auto";
    }
  }
}

/* ---------------- DOM copy & accurate countdown ---------------- */
function updateCopy(t) {
  const c = copyOf(t);
  $("eyebrow").textContent = c.eyebrow;
  $("headline").innerHTML = `${c.title[0]}<br><em>${c.title[1]}</em>`;
  $("description").textContent = c.description;
  const cd = getFestivalCountdown(active, new Date());
  $("countdown").hidden = !cd;
  if (cd) {
    const cel = $("count-celebrate");
    $("count-label").textContent = lang === "zh" ? cd.labelZh : cd.labelEn;
    if (cd.isFestivalActive && cd.days === 0) {
      $("count-value").textContent = lang === "zh" ? cd.celebrateZh : cd.celebrateEn;
      if (cel) cel.hidden = true;
    } else {
      $("count-value").textContent = `${String(cd.days).padStart(2, "0")} ${L().daysUnit}`;
      const lbl = lang === "zh" ? cd.labelZh : cd.labelEn;
      const celText = lang === "zh" ? cd.celebrateZh : cd.celebrateEn;
      if (cel) { cel.hidden = !celText || lbl.includes(celText); cel.textContent = celText; }
    }
  }
  const worksButton = $("works-button"); if (worksButton) worksButton.setAttribute("aria-pressed", String(active === "works"));
  const globeCtrls = $("globe-controls"); if (globeCtrls) globeCtrls.hidden = active !== "globe";
  const globeHud = $("globe-hud"); if (globeHud) globeHud.hidden = active !== "globe";
  const finaleBtn = $("finale-button"); if (finaleBtn) finaleBtn.hidden = !isFireworkWorld();
  syncGlobeHudButtons();
  const hint = $("hint");
  if (hint && c.hint) {
    hint.textContent = innerWidth < 700 ? c.hint.replace("SCROLL TO ZOOM", "PINCH TO ZOOM").replace("滚轮缩放", "双指缩放") : c.hint;
    hint.classList.add("show"); clearTimeout(updateCopy.timer); updateCopy.timer = setTimeout(() => hint.classList.remove("show"), 5600);
  }
}

/* ---------------- voice guide UI ---------------- */
function populateVoiceSelect() {
  const sel = $("voice-select"); if (!sel || !voice) return;
  const voices = voice.listVoices();
  const curVal = voice.getState().selectedVoice || "";
  sel.replaceChildren();
  const defOpt = document.createElement("option"); defOpt.value = ""; defOpt.textContent = L().voiceAutoOpt; sel.append(defOpt);
  for (const v of voices) {
    const opt = document.createElement("option"); opt.value = v.name;
    const text = v.label || v.name;
    opt.textContent = `${v.recommended ? "★ " : ""}${text.slice(0, 32)}`;
    if (v.name === curVal) opt.selected = true;
    sel.append(opt);
  }
}

function refreshVoiceCopy() {
  const ui = L();
  const set = (id, text) => { const el = $(id); if (el) el.textContent = text; };
  set("voice-kicker", ui.voiceKicker); set("voice-title", ui.voiceTitle);
  set("voice-select-label", ui.voiceSelect); set("voice-cue-open", ui.voiceOpenCue);
  for (const b of document.querySelectorAll(".voice-chapter")) {
    const c = chapterById(b.dataset.chapter); if (!c) continue;
    const strong = b.querySelector("strong"), em = b.querySelector("em");
    if (strong) strong.textContent = labelOf(c, lang);
    if (em) em.textContent = subOf(c, lang);
    b.setAttribute("aria-label", `${labelOf(c, lang)} · ${subOf(c, lang)}`);
  }
  populateVoiceSelect();
}

function syncVoiceChrome(s) {
  const ui = L(), btn = $("voice-toggle"), lbl = $("voice-toggle-label"), panel = $("voice-panel");
  if (btn) {
    btn.classList.toggle("speaking", !!(s && s.speaking && !s.paused));
    btn.classList.toggle("paused", !!(s && s.paused));
    btn.setAttribute("aria-pressed", String(!!(s && s.speaking)));
    btn.setAttribute("aria-expanded", String(voicePanelOpen));
  }
  if (lbl) lbl.textContent = !s ? ui.voice : (s.speaking && !s.paused ? ui.voiceOnAir : (s.paused ? ui.voicePaused : ui.voice));
  if (!panel || !s) return;
  const playing = s.speaking && !s.paused;
  panel.classList.toggle("speaking", playing); panel.classList.toggle("paused", !!s.paused); panel.classList.toggle("error", s.status === "error");
  const errorText = s.error === "unsupported" ? ui.voiceNoSupport : ui.voiceError;
  if ($("voice-now-label")) $("voice-now-label").textContent = s.status === "error" ? errorText : (s.status === "idle" ? ui.voiceReady : ((s.paused ? ui.voicePaused : ui.voiceOnAir) + (s.chapterLabel ? ` · ${s.chapterLabel}` : "")));
  if ($("voice-subtitle")) $("voice-subtitle").textContent = s.status === "idle" ? ui.voiceIntro : (s.status === "error" ? errorText : (s.subtitle || ui.voiceIntro));
  if ($("voice-progress-bar")) $("voice-progress-bar").style.width = `${s.status === "idle" || s.status === "error" ? 0 : s.progress}%`;
  if ($("voice-count")) $("voice-count").textContent = s.index ? ui.voiceCount(s.index, s.total) : "";
  if ($("voice-play")) $("voice-play").textContent = s.speaking ? (s.paused ? ui.voiceResume : ui.voicePause) : ui.voicePlayAll;
  if ($("voice-stop")) $("voice-stop").hidden = !s.speaking;
  document.querySelectorAll(".voice-chapter").forEach(b => {
    const on = s.chapterId === b.dataset.chapter;
    b.setAttribute("aria-pressed", String(on)); b.classList.toggle("playing", on && playing);
  });
  document.querySelectorAll("[data-voice-rate]").forEach(b => {
    b.setAttribute("aria-pressed", String(Math.abs(Number(b.dataset.voiceRate) - s.rate) < 0.02));
  });
  if ($("voice-note")) $("voice-note").textContent = !s.supported ? ui.voiceNoSupport : (s.status === "error" ? ui.voiceError : ui.voiceNote);
  if (s.status === "idle" && $("voice-cue")) $("voice-cue").hidden = true;
}

function onVoiceState(s) {
  syncVoiceChrome(s);
  document.body.dataset.voiceState = s.status;
  document.body.dataset.voiceChapter = s.chapterId || "";
  document.body.dataset.voiceProgress = String(s.progress);
  document.body.dataset.voiceEngine = s.engine || "none";
  if (s.speaking && !s.paused) {
    audio.duck(0.18);
    if (prevVoiceStatus === "idle") audio.broadcastJingle("start");
  } else {
    audio.unduck();
    if (prevVoiceStatus !== "idle" && prevVoiceStatus !== "error" && s.status === "idle") audio.broadcastJingle("end");
  }
  prevVoiceStatus = s.status;
}

function onVoiceCue(cue) {
  const work = ALL_WORKS.find(w => w.id === cue.workId);
  if (!work) return;
  activeCueWorkId = work.id;
  if ($("voice-cue") && $("voice-cue-text")) {
    $("voice-cue").hidden = false;
    $("voice-cue-text").textContent = `${work.name} · ${lang === "zh" ? work.taglineZh : work.tagline}`;
  }
  if (active === "globe" && globeState) flyGlobeToWork(globeState, work.id);
  else if (active === "works") focusWorkInStarMap(work.id);
}

function buildVoiceUi() {
  const list = $("voice-chapters");
  if (list) {
    list.replaceChildren();
    for (const c of BRIEFING_CHAPTERS) {
      const b = document.createElement("button"); b.type = "button"; b.className = "voice-chapter"; b.dataset.chapter = c.id; b.setAttribute("aria-pressed", "false");
      b.innerHTML = `<span class="voice-chapter-no">${c.no}</span><span class="voice-chapter-text"><strong></strong><em></em></span><span class="voice-eq" aria-hidden="true"><i></i><i></i><i></i></span>`;
      b.addEventListener("click", () => { audio.unlock(); audio.tick(); voice?.play(c.id); });
      list.append(b);
    }
  }
  $("voice-toggle")?.addEventListener("click", () => { audio.unlock(); toggleVoicePanel(); });
  $("voice-close")?.addEventListener("click", () => toggleVoicePanel(false));
  $("voice-play")?.addEventListener("click", () => {
    audio.unlock(); if (!voice) return;
    const s = voice.getState();
    if (s.speaking) s.paused ? voice.resume() : voice.pause();
    else voice.play(ALL_CHAPTER_ID);
  });
  $("voice-prev")?.addEventListener("click", () => { audio.unlock(); voice?.prev(); });
  $("voice-next")?.addEventListener("click", () => { audio.unlock(); voice?.next(); });
  $("voice-stop")?.addEventListener("click", () => voice?.stop());
  $("voice-select")?.addEventListener("change", e => voice?.setVoiceName(e.target.value));
  $("voice-cue-open")?.addEventListener("click", () => { if (activeCueWorkId) openWorkCard(activeCueWorkId); });
  document.querySelectorAll("[data-voice-rate]").forEach(b => {
    b.addEventListener("click", () => voice?.setRate(Number(b.dataset.voiceRate)));
  });
  refreshVoiceCopy();
  if (voice) syncVoiceChrome(voice.getState());
}

function toggleVoicePanel(force) {
  const panel = $("voice-panel"); if (!panel) return;
  const next = typeof force === "boolean" ? force : !voicePanelOpen;
  voicePanelOpen = next; clearTimeout(voicePanelTimer);
  if (next) { panel.hidden = false; requestAnimationFrame(() => panel.classList.add("open")); }
  else { panel.classList.remove("open"); voicePanelTimer = setTimeout(() => { if (!voicePanelOpen) panel.hidden = true; }, 280); }
  $("voice-toggle")?.setAttribute("aria-expanded", String(next));
  if (voice) syncVoiceChrome(voice.getState());
}

function toggleOpticsPanel(force) {
  const panel = $("globe-optics-panel"); if (!panel) return;
  const next = typeof force === "boolean" ? force : !opticsPanelOpen;
  opticsPanelOpen = next && active === "globe";
  clearTimeout(opticsPanelTimer);
  if (opticsPanelOpen) {
    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add("open"));
  } else {
    panel.classList.remove("open");
    opticsPanelTimer = setTimeout(() => { if (!opticsPanelOpen) panel.hidden = true; }, 220);
  }
  syncGlobeHudButtons();
}

function toggleGlobeFullscreen(force, fromNativeEvent = false) {
  const next = typeof force === "boolean" ? force : !globeFullscreen;
  globeFullscreen = next && active === "globe";
  document.body.classList.toggle("globe-fullscreen", globeFullscreen);
  document.body.dataset.globeFullscreen = String(globeFullscreen);
  const exitBtn = $("globe-exit-fs");
  if (exitBtn) exitBtn.hidden = !globeFullscreen;
  if (!fromNativeEvent) {
    try {
      const rootEl = document.documentElement;
      if (globeFullscreen && !document.fullscreenElement) {
        const req = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
        req?.call(rootEl)?.catch?.(() => {});
      } else if (!globeFullscreen && document.fullscreenElement) {
        document.exitFullscreen?.()?.catch?.(() => {});
      }
    } catch {}
  }
  syncGlobeHudButtons();
  if (paused) renderOnce();
}

function syncGlobeHudButtons() {
  const ui = L();
  const opts = getGlobeOptions(globeState);
  const tiltBtn = $("globe-tilt-btn");
  if (tiltBtn) {
    tiltBtn.textContent = ui.globeTilt;
    tiltBtn.setAttribute("aria-pressed", String(!!(globeState && globeState.tCamTilt > 0.12)));
  }
  const solarBtn = $("globe-solar-btn");
  if (solarBtn) {
    solarBtn.textContent = ui.globeSolar;
    solarBtn.setAttribute("aria-pressed", String(!!(globeState && globeState.solarTimelapse)));
  }
  const tourBtn = $("globe-tour-btn");
  if (tourBtn) {
    const on = !!(globeState && globeState.tour?.active);
    tourBtn.textContent = on ? ui.globeTourStop : ui.globeTour;
    tourBtn.setAttribute("aria-pressed", String(on));
  }
  const optBtn = $("globe-optics-btn");
  if (optBtn) {
    optBtn.textContent = ui.globeOptics;
    optBtn.setAttribute("aria-pressed", String(opticsPanelOpen));
    optBtn.setAttribute("aria-expanded", String(opticsPanelOpen));
  }
  const fsBtn = $("globe-fullscreen-btn");
  if (fsBtn) {
    fsBtn.textContent = globeFullscreen ? ui.globeExitFs : ui.globeFullscreen;
    fsBtn.setAttribute("aria-pressed", String(globeFullscreen));
  }
  const exitBtn = $("globe-exit-fs");
  if (exitBtn) {
    exitBtn.textContent = ui.globeExitFs;
    exitBtn.hidden = !globeFullscreen;
  }
  if ($("optics-title")) $("optics-title").textContent = ui.opticsTitle;
  if ($("optics-lighting-label")) $("optics-lighting-label").textContent = ui.opticsLighting;
  if ($("optics-layers-label")) $("optics-layers-label").textContent = ui.opticsLayers;
  if ($("optics-presets-label")) $("optics-presets-label").textContent = ui.opticsPresets;
  if ($("optics-jump-label")) $("optics-jump-label").textContent = ui.opticsJump;

  const lightLabels = { daynight: ui.lightDaynight, daylight: ui.lightDaylight, night: ui.lightNight };
  document.querySelectorAll("button[data-globe-lighting]").forEach(b => {
    const k = b.dataset.globeLighting;
    if (lightLabels[k]) b.textContent = lightLabels[k];
    b.setAttribute("aria-pressed", String(opts.lighting === k));
  });
  const optLabels = { lights: ui.optLights, clouds: ui.optClouds, atmosphere: ui.optAtmo, orbits: ui.optOrbits, labels: ui.optLabels, borders: ui.optBorders };
  document.querySelectorAll("button[data-globe-opt]").forEach(b => {
    const k = b.dataset.globeOpt;
    const span = b.querySelector("span");
    if (span && optLabels[k]) span.textContent = optLabels[k];
    b.setAttribute("aria-pressed", String(!!opts[k]));
  });
  const presetLabels = { "clean-hd": ui.presetCleanHd, "night-glow": ui.presetNightGlow, balanced: ui.presetBalanced };
  document.querySelectorAll("button[data-globe-preset]").forEach(b => {
    const k = b.dataset.globePreset;
    if (presetLabels[k]) b.textContent = presetLabels[k];
  });
  document.querySelectorAll("button[data-globe-jump]").forEach(b => {
    const parts = (b.dataset.globeJump || "").split(",");
    if (parts.length >= 6) b.textContent = lang === "zh" ? parts[4].split(" · ")[0] : parts[5];
  });
  if (globeState) {
    document.querySelectorAll("button[data-globe-layer]").forEach(x => x.classList.toggle("active", x.dataset.globeLayer === globeState.layer));
  }
}

/* ---------------- chrome & cards ---------------- */
function refreshChrome() {
  const ui = L(); refreshVoiceCopy();
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.body.classList.toggle("lang-zh", lang === "zh"); document.body.classList.toggle("lang-en", lang === "en");
  document.title = ui.title;
  const langButton = $("lang-toggle");
  if (langButton) { langButton.textContent = ui.langSwitch; langButton.setAttribute("aria-pressed", String(lang === "en")); }
  if ($("works-button")) $("works-button").textContent = ui.works;
  if ($("auto-theme")) $("auto-theme").textContent = ui.auto;
  if ($("dock-label")) $("dock-label").textContent = ui.dock;
  if ($("reset-view")) $("reset-view").textContent = ui.resetView;
  if ($("finale-button")) $("finale-button").textContent = ui.finale;
  if ($("layer-daynight")) $("layer-daynight").textContent = ui.layerDay;
  if ($("layer-hdtopo")) $("layer-hdtopo").textContent = ui.layerTopo;
  if ($("layer-orbits")) $("layer-orbits").textContent = ui.layerOrbits;
  if ($("layer-wind")) $("layer-wind").textContent = ui.layerWind;
  if ($("globe-probe-zoom")) $("globe-probe-zoom").textContent = ui.probeZoom;
  if ($("globe-probe-work")) $("globe-probe-work").textContent = ui.probeWork;
  if ($("interaction-hint")) $("interaction-hint").textContent = ui.hintFoot;
  if ($("primary-link")) $("primary-link").innerHTML = ui.cta;
  if ($("boot-sub") && !$("boot-sub").dataset.locked) $("boot-sub").textContent = ui.bootSub;
  if ($("fallback-title")) $("fallback-title").textContent = ui.bootFail;
  if ($("fallback-text")) $("fallback-text").textContent = ui.fallback;
  document.querySelectorAll(".theme-button").forEach(b => { const t = THEMES[b.dataset.theme]; if (t) b.textContent = copyOf(t).label; });
  const soundButton = $("sound-toggle");
  if (soundButton) { const s = audio.state(); soundButton.setAttribute("aria-pressed", String(s.enabled)); soundButton.textContent = s.enabled ? ui.soundOn : ui.soundOff; }
  const motionButton = $("motion-toggle");
  if (motionButton) { motionButton.textContent = paused ? ui.resume : ui.pause; }
  if ($("work-card-close")) $("work-card-close").setAttribute("aria-label", ui.closeCard);
  if ($("work-card-prev")) $("work-card-prev").textContent = ui.prev;
  if ($("work-card-next")) $("work-card-next").textContent = ui.next;
  syncGlobeHudButtons();
  rebuildOverlayLabels();
  syncVoiceChrome(voice ? voice.getState() : null);
}

function setLang(next, persist = true) {
  lang = next === "en" ? "en" : "zh";
  if (persist) { try { localStorage.setItem("hm-experience-lang", lang); } catch {} }
  if (voice?.getState().speaking) voice.stop();
  refreshChrome();
  if (scene && active) updateCopy(THEMES[active]);
  if (activeProbe && active === "globe" && globeState) showGlobeProbe(activeProbe.lat, activeProbe.lon, activeProbe.customPlace);
  if (document.body.dataset.activeWork) openWorkCard(document.body.dataset.activeWork, true);
}

function buildDock() {
  const list = $("theme-list");
  for (const id of WORLD_ORDER) {
    const b = document.createElement("button"); b.type = "button"; b.className = "theme-button"; b.dataset.theme = id; b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => { auto = false; $("auto-theme").setAttribute("aria-pressed", "false"); setScene(id); });
    list.append(b);
  }
  $("auto-theme").addEventListener("click", () => { auto = true; $("auto-theme").setAttribute("aria-pressed", "true"); setScene(selectTheme(new Date())); });
  $("works-button")?.addEventListener("click", () => { auto = false; $("auto-theme").setAttribute("aria-pressed", "false"); setScene(active === "works" ? selectTheme(new Date()) : "works"); });
  $("lang-toggle")?.addEventListener("click", () => setLang(lang === "zh" ? "en" : "zh"));
  $("reset-view")?.addEventListener("click", () => { audio.tick(); resetOrbit(); if (paused) renderOnce(); });
  $("finale-button")?.addEventListener("click", triggerGrandFinale);
  document.querySelectorAll("button[data-globe-layer]").forEach(btn => {
    btn.addEventListener("click", () => {
      audio.tick(); setGlobeLayer(globeState, btn.dataset.globeLayer);
      document.querySelectorAll("button[data-globe-layer]").forEach(x => x.classList.toggle("active", x === btn));
      if (paused) renderOnce();
    });
  });
  $("globe-zoom-in")?.addEventListener("click", () => {
    if (!globeState) return;
    audio.tick();
    if (globeState.tour.active) { stopGlobeTour(globeState); syncGlobeHudButtons(); }
    setGlobeZoom(globeState, globeState.tZoom * 1.48);
    if (paused) renderOnce();
  });
  $("globe-zoom-out")?.addEventListener("click", () => {
    if (!globeState) return;
    audio.tick();
    if (globeState.tour.active) { stopGlobeTour(globeState); syncGlobeHudButtons(); }
    setGlobeZoom(globeState, globeState.tZoom / 1.48);
    if (paused) renderOnce();
  });
  $("globe-tilt-btn")?.addEventListener("click", () => {
    if (!globeState) return;
    audio.tick();
    if (globeState.tour.active) stopGlobeTour(globeState);
    const nextOn = globeState.tCamTilt <= 0.12;
    globeState.tCamTilt = nextOn ? 0.56 : 0;
    if (nextOn && globeState.tZoom < 2.6) setGlobeZoom(globeState, 3.2);
    syncGlobeHudButtons();
    if (paused) renderOnce();
  });
  $("globe-solar-btn")?.addEventListener("click", () => {
    if (!globeState) return;
    audio.tick();
    setGlobeSolarTimelapse(globeState, !globeState.solarTimelapse);
    syncGlobeHudButtons();
  });
  $("globe-tour-btn")?.addEventListener("click", () => {
    if (!globeState) return;
    audio.tick();
    if (globeState.tour.active) {
      stopGlobeTour(globeState);
    } else {
      startGlobeTour(globeState, c => showGlobeProbe(c.lat, c.lon, { name: c.city, nameEn: c.cityEn }));
    }
    syncGlobeHudButtons();
  });
  $("globe-probe-close")?.addEventListener("click", () => { audio.tick(); hideGlobeProbe(); });
  $("globe-probe-zoom")?.addEventListener("click", () => {
    if (!globeState || !activeProbe) return;
    audio.tick();
    stopGlobeTour(globeState);
    syncGlobeHudButtons();
    flyGlobeToLatLon(globeState, activeProbe.lat, activeProbe.lon, Math.min(GLOBE_MAX_ZOOM, Math.max(7.2, globeState.tZoom * 1.65)), 0.28);
    if (paused) renderOnce();
  });
  $("globe-probe-work")?.addEventListener("click", () => {
    if (activeProbe?.flagshipId) openWorkCard(activeProbe.flagshipId);
  });
  $("globe-optics-btn")?.addEventListener("click", () => { audio.tick(); toggleOpticsPanel(); });
  $("globe-optics-close")?.addEventListener("click", () => { audio.tick(); toggleOpticsPanel(false); });
  $("globe-fullscreen-btn")?.addEventListener("click", () => { audio.tick(); toggleGlobeFullscreen(); });
  $("globe-exit-fs")?.addEventListener("click", () => { audio.tick(); toggleGlobeFullscreen(false); });
  document.querySelectorAll("button[data-globe-lighting]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!globeState) return;
      audio.tick();
      setGlobeOption(globeState, "lighting", btn.dataset.globeLighting);
      syncGlobeHudButtons();
      if (paused) renderOnce();
    });
  });
  document.querySelectorAll("button[data-globe-opt]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!globeState) return;
      audio.tick();
      const k = btn.dataset.globeOpt;
      setGlobeOption(globeState, k, !globeState.opts[k]);
      syncGlobeHudButtons();
      if (paused) renderOnce();
    });
  });
  document.querySelectorAll("button[data-globe-preset]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!globeState) return;
      audio.tick();
      applyGlobeOpticsPreset(globeState, btn.dataset.globePreset);
      syncGlobeHudButtons();
      if (paused) renderOnce();
    });
  });
  document.querySelectorAll("button[data-globe-jump]").forEach(btn => {
    btn.addEventListener("click", () => {
      if (!globeState) return;
      const parts = (btn.dataset.globeJump || "").split(",");
      if (parts.length < 6) return;
      audio.tick(); audio.sonar(0);
      stopGlobeTour(globeState);
      const lat = Number(parts[0]), lon = Number(parts[1]), z = Number(parts[2]), tilt = Number(parts[3]);
      flyGlobeToLatLon(globeState, lat, lon, z, tilt);
      showGlobeProbe(lat, lon, { name: parts[4], nameEn: parts[5] });
      if (innerWidth <= 768) toggleOpticsPanel(false);
      syncGlobeHudButtons();
      if (paused) renderOnce();
    });
  });
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && globeFullscreen) {
      toggleGlobeFullscreen(false, true);
    }
  });
  refreshChrome();
}

function openWorkCard(id, reopen = false) {
  const work = ALL_WORKS.find(w => w.id === id); if (!work) return;
  const index = ALL_WORKS.indexOf(work), zh = lang === "zh", ui = L();
  $("work-card-kicker").textContent = zh ? work.tags : work.tagsEn;
  $("work-card-title").textContent = work.name;
  $("work-card-tagline").textContent = zh ? work.taglineZh : work.tagline;
  $("work-card-summary").textContent = zh ? work.summary : work.summaryEn;
  const stats = $("work-card-stats"); stats.replaceChildren();
  for (const chip of (zh ? work.chips : work.chipsEn)) { const li = document.createElement("li"); li.textContent = chip; stats.append(li); }
  const links = $("work-card-links"); links.replaceChildren();
  const addLink = (href, label, primary) => {
    const a = document.createElement("a"); a.href = href; a.textContent = label; a.target = "_blank"; a.rel = "noopener noreferrer";
    if (primary) a.className = "primary-link"; links.append(a);
  };
  addLink(work.siteUrl, ui.liveDemo, true);
  if (work.githubUrl) {
    addLink(work.githubUrl, ui.source, false);
    if (work.githubUrl.includes("github.com")) addLink(`${work.githubUrl}/issues`, ui.issues, false);
  }
  if ($("work-card-index")) $("work-card-index").textContent = `${index + 1} / ${ALL_WORKS.length}`;
  const backdrop = $("work-card-backdrop"); backdrop.hidden = false; document.body.dataset.activeWork = id;
  requestAnimationFrame(() => backdrop.classList.add("open"));
  if (!reopen) { $("work-card-close").focus(); audio.cardOpen(); }
}

function navigateWork(step) {
  const current = document.body.dataset.activeWork || ALL_WORKS[0].id;
  const index = ALL_WORKS.findIndex(w => w.id === current);
  const next = ALL_WORKS[(index + step + ALL_WORKS.length) % ALL_WORKS.length];
  if (active === "globe" && globeState) flyGlobeToWork(globeState, next.id);
  else if (active === "works") focusWorkInStarMap(next.id);
  openWorkCard(next.id);
}

function closeWorkCard() {
  const backdrop = $("work-card-backdrop"); if (!backdrop || backdrop.hidden) return;
  backdrop.classList.remove("open"); backdrop.hidden = true; delete document.body.dataset.activeWork; audio.cardClose();
}

function setTooltip(work, place) {
  const tip = $("work-tip"); if (!tip) return;
  if (!work) { tip.hidden = true; return; }
  tip.textContent = `${work.name}${place ? ` · ${place}` : ""} · ${lang === "zh" ? work.taglineZh : work.tagline}`;
  tip.hidden = false;
  tip.style.transform = `translate(${clamp(cursor.x + 18, 12, innerWidth - 260)}px,${clamp(cursor.y + 16, 12, innerHeight - 60)}px)`;
}

/* ---------------- interaction & 360° drag-through orbit ---------------- */
const ndcFrom = (cx, cy) => new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
const isFireworkWorld = () => active === "newyear" || active === "spring" || active === "national";

function setHover(id, work, place) {
  if (hoveredWork !== id || setHover.place !== (place || null)) { hoveredWork = id; setHover.place = place || null; setTooltip(work || null, place || null); }
}

function frontGlobeHit(hit) {
  if (active !== "globe" || !globeState) return true;
  const mk = globeState.markers.find(m => m.work.id === hit.object.userData.workId); if (!mk) return true;
  const wp = new THREE.Vector3(), center = new THREE.Vector3();
  mk.holder.getWorldPosition(wp); globeState.group.getWorldPosition(center);
  return wp.sub(center).normalize().dot(camera.position.clone().sub(wp).normalize()) > 0.04;
}

function updateHover(clientX, clientY) {
  if ((active !== "works" && active !== "globe") || orbit.dragging) return;
  raycaster.setFromCamera(ndcFrom(clientX, clientY), camera);
  const hit = raycaster.intersectObjects(workPickables, false).find(h => h.object.userData.workId && frontGlobeHit(h));
  let work = null, place = null;
  if (hit) {
    work = ALL_WORKS.find(w => w.id === hit.object.userData.workId) || null;
    if (work && active === "globe") {
      const mk = globeState?.markers.find(m => m.work.id === work.id);
      if (mk) place = lang === "zh" ? mk.m.city : mk.m.cityEn;
    }
  }
  setHover(hit ? hit.object.userData.workId : null, work, place);
}

function showCharge(x, y) { const el = $("charge"); if (!el) return; el.hidden = false; el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.setProperty("--p", "0"); if (el.querySelector("span")) el.querySelector("span").textContent = "×1.0"; }
function hideCharge() { const el = $("charge"); if (el) el.hidden = true; delete document.body.dataset.charge; audio.stopCharge(); hold.active = false; }
function updateChargeUi() {
  if (!hold.active) return;
  const level = clamp((performance.now() - hold.t0) / 900, 0, 1), power = 1 + level * 1.4;
  const el = $("charge"); if (el && !el.hidden) { el.style.setProperty("--p", level.toFixed(3)); if (el.querySelector("span")) el.querySelector("span").textContent = `×${power.toFixed(1)}`; }
  document.body.dataset.charge = power.toFixed(2); audio.updateCharge(level);
}

function raycastEarthLatLon(clientX, clientY) {
  if (active !== "globe" || !globeState?.earth) return null;
  raycaster.setFromCamera(ndcFrom(clientX, clientY), camera);
  const hits = raycaster.intersectObject(globeState.earth, false);
  if (!hits.length) return null;
  const worldPoint = hits[0].point.clone();
  const localPoint = worldPoint.clone();
  globeState.spin.worldToLocal(localPoint);
  const { lat, lon } = vecToLatLon(localPoint);
  return { lat, lon, worldPoint };
}

function poke(clientX, clientY, power = 1) {
  const t = THEMES[active];
  raycaster.setFromCamera(ndcFrom(clientX, clientY), camera);
  const point = new THREE.Vector3();
  const hitPoint = raycaster.ray.intersectPlane(clickPlane, point) ? point.clone() : new THREE.Vector3(ndcFrom(clientX, clientY).x * 8, ndcFrom(clientX, clientY).y * 4 + 2, -1.5);
  if (active === "works") {
    const hit = raycaster.intersectObjects(workPickables, false).find(h => h.object.userData.workId);
    if (hit) { focusWorkInStarMap(hit.object.userData.workId); openWorkCard(hit.object.userData.workId); return; }
  }
  if (active === "globe") {
    const hit = raycaster.intersectObjects(workPickables, false).find(h => h.object.userData.workId && frontGlobeHit(h));
    if (hit) {
      bump("userPokes"); bump("globePicks");
      const mk = globeState?.markers.find(m => m.work.id === hit.object.userData.workId);
      if (mk) {
        stopGlobeTour(globeState);
        syncGlobeHudButtons();
        flyGlobeToWork(globeState, mk.work.id, Math.max(globeState.tZoom, 3.6));
        mk.holder.getWorldPosition(tmpV); spawnFlash(tmpV, mk.work.accent, 3.6);
        spawnBurst(sparkFx.pool, [tmpV.x, tmpV.y, tmpV.z], 70, Math.random, { shell: "peony" });
      }
      audio.chime(); openWorkCard(hit.object.userData.workId); return;
    }
    const surf = raycastEarthLatLon(clientX, clientY);
    if (surf) {
      bump("userPokes"); bump("globePings");
      showGlobeProbe(surf.lat, surf.lon);
      spawnBurst(sparkFx.pool, [surf.worldPoint.x, surf.worldPoint.y, surf.worldPoint.z], 48, Math.random, { shell: "ring", tone: 4 });
      spawnFlash(surf.worldPoint, t.accent, 2.2);
      audio.sonar(clamp(surf.worldPoint.x / 8, -0.9, 0.9));
      return;
    }
    bump("userPokes"); bump("globePings");
    spawnBurst(sparkFx.pool, [hitPoint.x, hitPoint.y, hitPoint.z], 56, Math.random, { shell: "ring", tone: 4 });
    spawnFlash(hitPoint, t.accent, 2.8); audio.sonar(clamp(hitPoint.x / 8, -0.9, 0.9)); return;
  }
  bump("userPokes");
  if (active === "christmas" && giftPickables.length) {
    const giftHits = raycaster.intersectObjects(giftPickables, true);
    if (giftHits.length) {
      let target = giftHits[0].object; while (target && !giftPickables.includes(target)) target = target.parent;
      popGift(target || giftPickables[0]); return;
    }
  }
  if (treeState) {
    if (active === "maple") { if (raycaster.intersectObject(treeState.group, true).length) { shakeTree(); return; } spawnLeafBurst(t, hitPoint, 10); audio.leafShake(); return; }
    shakeTree(); return;
  }
  if (fireworksSystem && isFireworkWorld()) {
    const toneIndex = userTone++ % FIREWORK_PALETTE.length;
    detonateAt(hitPoint, Math.min(300, Math.round(145 + power * 85)), toneIndex, power, SHELL_TYPES[toneIndex % SHELL_TYPES.length]);
    document.body.dataset.burstPower = power.toFixed(2); bump("userBursts"); return;
  }
  spawnBurst(sparkFx.pool, [hitPoint.x, hitPoint.y, hitPoint.z], 68, Math.random, { shell: "peony" });
  spawnFlash(hitPoint, t.accent, 3.0);
  if (active === "lantern" || active === "dragonboat" || active === "midautumn") { spawnRipple(hitPoint, active === "midautumn" ? 0xffe6b0 : 0xbfe6e0); if (waterSystem && active === "dragonboat") waterSystem.bounce = 1; }
  if (active === "mayday" && gearsState) { gearsState.boost = 1; audio.gearClick(); bump("gearBoosts"); }
  if (active === "national") flagBoost = 1;
}

function onPointerDown(e) {
  const canvas = $("world");
  const labelBtn = e.target?.closest?.(".globe-city-label, .globe-minor-city, .work-star-label");
  if (e.target !== canvas && !labelBtn) return;
  audio.unlock();
  if (e.pointerType === "mouse") orbit.pointers.clear();
  if (e.target === canvas) canvas.setPointerCapture?.(e.pointerId);
  orbit.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (orbit.pointers.size === 1) {
    orbit.dragging = true; orbit.moved = 0; orbit.vYaw = 0; orbit.vPitch = 0;
    orbit.downButton = e.pointerType === "mouse" ? e.button : 0;
    orbit.tiltDrag = active === "globe" && (e.button === 2 || e.shiftKey);
    const allowLabelTap = !orbit.tiltDrag && orbit.downButton === 0;
    orbit.downLabelWorkId = allowLabelTap && labelBtn ? (labelBtn.dataset.workId || "") : "";
    orbit.downMinorCity = allowLabelTap && labelBtn?.dataset?.cityName ? (WORLD_CITIES.find(c => c.name === labelBtn.dataset.cityName) || null) : null;
    if (!labelBtn && orbit.downButton === 0) {
      hold.t0 = performance.now();
      if (isFireworkWorld()) { hold.active = true; showCharge(e.clientX, e.clientY); audio.startCharge(); }
    }
  } else if (orbit.pointers.size === 2) {
    const [a, b] = [...orbit.pointers.values()]; orbit.pinchStart = Math.hypot(a.x - b.x, a.y - b.y);
    orbit.downLabelWorkId = ""; orbit.downMinorCity = null; orbit.tiltDrag = false;
    if (hold.active) hideCharge();
  }
}

function onPointerMove(e) {
  if (lastPointer) {
    const wx = e.clientX - lastPointer.x, wy = e.clientY - lastPointer.y;
    if (Math.abs(wx) + Math.abs(wy) < 180) { wind.x = clamp(wind.x + wx * 0.004, -2.0, 2.0); wind.z = clamp(wind.z - wy * 0.0022, -1.1, 1.1); }
  }
  lastPointer = { x: e.clientX, y: e.clientY }; cursor.x = e.clientX; cursor.y = e.clientY; cursor.seen = true;
  mouseTarget.x = clamp(e.clientX / innerWidth * 2 - 1, -1, 1); mouseTarget.y = clamp(1 - e.clientY / innerHeight * 2, -1, 1);
  emitTrail(e.clientX, e.clientY);
  if (orbit.pointers.has(e.pointerId)) {
    if (e.pointerType === "mouse" && e.buttons === 0) {
      orbit.pointers.clear(); orbit.dragging = false; orbit.tiltDrag = false; orbit.downButton = 0; orbit.downLabelWorkId = ""; orbit.downMinorCity = null; hideCharge();
      return;
    }
    const prev = orbit.pointers.get(e.pointerId); orbit.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (orbit.pointers.size === 1 && orbit.dragging) {
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      orbit.moved += Math.abs(dx) + Math.abs(dy);
      if (hold.active && orbit.moved > 9) hideCharge();
      if (active === "globe" && globeState) {
        if (orbit.moved > 3 && globeState.tour.active) {
          stopGlobeTour(globeState);
          syncGlobeHudButtons();
        }
        const sens = 1 / Math.pow(Math.max(1, globeState.zoom || 1), 0.78);
        if (orbit.tiltDrag) {
          globeState.tCamTilt = clamp(globeState.tCamTilt - dy * 0.0055, 0, 0.95);
          globeState.tRotY += dx * 0.0048 * sens;
          syncGlobeHudButtons();
        } else {
          globeState.tRotY += dx * 0.0068 * sens;
          globeState.tRotX = clamp(globeState.tRotX + dy * 0.0052 * sens, -1.55, 1.55);
          globeState.vRotY = dx * 0.0058 * sens;
          globeState.vRotX = dy * 0.004 * sens;
        }
      } else if (active === "works" && worksPivot) {
        worksRot.ty += dx * 0.0068; worksRot.tx = clamp(worksRot.tx + dy * 0.0052, -0.95, 0.95);
        worksRot.vy = dx * 0.0058; worksRot.vx = dy * 0.004;
      } else {
        orbit.tYaw += dx * 0.0048; orbit.tPitch = clamp(orbit.tPitch - dy * 0.0032, -0.35, 0.55);
        orbit.vYaw = dx * 0.004; orbit.vPitch = -dy * 0.0025;
      }
      if (paused) renderOnce();
    } else if (orbit.pointers.size === 2) {
      const [a, b] = [...orbit.pointers.values()], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (orbit.pinchStart > 0) {
        if (active === "globe" && globeState) {
          if (globeState.tour.active) { stopGlobeTour(globeState); syncGlobeHudButtons(); }
          setGlobeZoom(globeState, globeState.tZoom * Math.exp((d - orbit.pinchStart) * 0.0075));
        } else {
          orbit.tDist = clamp(orbit.tDist - (d - orbit.pinchStart) * 0.035, orbit.baseDist * 0.5, orbit.baseDist * 1.65);
        }
      }
      orbit.pinchStart = d; orbit.moved += 10;
      if (paused) renderOnce();
    }
    return;
  }
  if (active === "works" || active === "globe") updateHover(e.clientX, e.clientY);
}

function onPointerUp(e) {
  if (!orbit.pointers.has(e.pointerId)) return;
  orbit.pointers.delete(e.pointerId);
  if (orbit.pointers.size === 0) {
    const labelId = orbit.downLabelWorkId;
    const minorCity = orbit.downMinorCity;
    const wasTilt = orbit.tiltDrag;
    const isPrimary = e.pointerType !== "mouse" || orbit.downButton === 0;
    const wasClick = isPrimary && orbit.moved < 7 && !wasTilt;
    const charged = hold.active, power = charged ? clamp(1 + (performance.now() - hold.t0) / 900, 1, 2.4) : 1;
    orbit.dragging = false; orbit.tiltDrag = false; orbit.downButton = 0; orbit.downLabelWorkId = ""; orbit.downMinorCity = null; hideCharge();
    if (wasClick) {
      if (minorCity) focusMinorCity(minorCity);
      else if (labelId) openLabelWork(labelId);
      else poke(e.clientX, e.clientY, power);
      if (paused) renderOnce();
    }
  }
}

function onDoubleClick(e) {
  if (active !== "globe" || !globeState) return;
  if (e.target?.closest?.(".voice-panel, .work-card, .globe-probe, .globe-optics-panel, .globe-exit-fs, .stage-bar, .theme-dock, .topbar, .globe-city-label, .globe-minor-city, .work-star-label")) return;
  const surf = raycastEarthLatLon(e.clientX, e.clientY);
  if (!surf) return;
  audio.unlock(); audio.sonar(0);
  stopGlobeTour(globeState);
  syncGlobeHudButtons();
  const nextZoom = Math.min(GLOBE_MAX_ZOOM, Math.max(2.4, globeState.tZoom * 2.15));
  flyGlobeToLatLon(globeState, surf.lat, surf.lon, nextZoom, nextZoom >= 5.5 ? 0.28 : null);
  showGlobeProbe(surf.lat, surf.lon);
  if (paused) renderOnce();
}

function resetOrbit() {
  orbit.tYaw = 0; orbit.tPitch = 0; orbit.yaw = 0; orbit.pitch = 0; orbit.vYaw = 0; orbit.vPitch = 0;
  orbit.dist = orbit.baseDist; orbit.tDist = orbit.baseDist;
  if (globeState) {
    globeState.tRotY = THREE.MathUtils.degToRad(-112 - 90); globeState.tRotX = 0.36; globeState.vRotY = 0; globeState.vRotX = 0;
    globeState.tZoom = 1.0; globeState.tCamTilt = 0.0;
    stopGlobeTour(globeState);
    setGlobeSolarTimelapse(globeState, false);
    hideGlobeProbe();
    syncGlobeHudButtons();
  }
  if (worksPivot) { worksRot.ty = 0; worksRot.tx = 0.18; worksRot.vy = 0; worksRot.vx = 0; }
  setHover(null, null);
}

/* ---------------- scene lifecycle ---------------- */
function clearScene() {
  clearFinale();
  hideGlobeProbe();
  if (opticsPanelOpen) toggleOpticsPanel(false);
  if (globeFullscreen) toggleGlobeFullscreen(false);
  document.body.classList.remove("globe-deep-zoom");
  const disposeObj = grp => { if (!grp) return; scene.remove(grp); grp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); }); };
  disposeObj(root); disposeObj(fxLayer);
  if (fireworksTexture) { fireworksTexture.dispose(); fireworksTexture = null; }
  root = new THREE.Group(); scene.add(root); fxLayer = new THREE.Group(); scene.add(fxLayer);
  targets.length = 0; driftTargets.length = 0; spinTargets.length = 0; fallingLeaves.length = 0; pickables.length = 0; workNodes.length = 0; workPickables.length = 0; ripples.length = 0; flashes.length = 0;
  if (diorama?.textures) diorama.textures.forEach(tx => { try { tx.dispose(); } catch {} });
  particles = null; particleVel = null; sparkFx = null; fireworksSystem = null; trailFx = null; waterSystem = null; flagSystem = null; treeState = null; gearsState = null; worksCore = null; worksPivot = null; treeAnchor = null; leafBurst = null; starField = null; sky = null; diorama = null;
  if (globeState?.textures) Object.values(globeState.textures).forEach(tx => { try { tx?.dispose?.(); } catch {} });
  globeState = null; beamGroup = null; sheenMesh = null; shocks.length = 0; burstLights.length = 0; wind.x = 0; wind.z = 0;
  hoveredWork = null; flagBoost = 0; giftPickables.length = 0; giftPops.length = 0; hideCharge();
  for (const k of ["activeWork", "burstPower", "globeMarkers", "globeTicks", "globeZoom", "globeLayer", "globeLighting", "globeLights", "globeClouds", "globeAtmo", "globeOrbits", "globeLabels", "globeBorders", "globeDetailRenders", "globeFullscreen", "fireworkBursts", "waterTicks", "flagTicks", "gearTicks", "mapleLeafTicks", "driftTicks"]) {
    delete document.body.dataset[k];
  }
  setTooltip(null); closeWorkCard();
}

function setScene(id) {
  if (!THEMES[id]) return;
  active = id; const t = THEMES[id];
  const fade = $("scene-fade");
  if (fade && sceneBooted) { fade.classList.add("on"); clearTimeout(setScene.fadeTimer); setScene.fadeTimer = setTimeout(() => fade.classList.remove("on"), 120); }
  clearScene(); resetOrbit();
  addLights(t); makeSky(t); addStars(t);
  if (t.kind !== "globe" && t.kind !== "works") makeGround(t); else addBeams(t);
  initSparkFx(); initTrail();
  if (t.kind === "maple") { const r = buildMapleWorld({ root, fxLayer, t, leafTexture, glowSprite, pickables, fallingLeaves }); treeState = r.treeState; treeAnchor = r.treeAnchor; leafBurst = r.leafBurst; }
  else if (t.kind === "fireworks") buildFireworksTown({ root, glowSprite });
  else if (t.kind === "christmas") { treeState = buildChristmas({ root, t, glowSprite, pickables, giftPickables, targets }).treeState; }
  else if (t.kind === "spring") buildSpringScene({ root, t, glowSprite, targets });
  else if (t.kind === "lantern") buildLanternFestival({ root, glowSprite, targets, driftTargets });
  else if (t.kind === "moon") buildMoon({ root, glowSprite, driftTargets });
  else if (t.kind === "boat") waterSystem = buildBoat({ root, t, glowSprite, driftTargets });
  else if (t.kind === "gears") gearsState = buildGears({ root, t, glowSprite, spinTargets, targets });
  else if (t.kind === "flag") flagSystem = buildFlag({ root, t, glowSprite });
  else if (t.kind === "globe") globeState = addGlobeWorld({ root, renderer, theme: t, workPickables, glowSprite });
  else if (t.kind === "works") addWorks(t);
  if (t.kind === "fireworks" || t.kind === "spring" || t.kind === "flag") initFireworks();
  diorama = createDiorama(root, t);
  makeParticles(t, t.kind === "christmas" ? "snow" : t.kind === "spring" ? "petal" : t.kind === "fireworks" ? "fireworks" : t.kind === "boat" ? "spray" : t.kind === "lantern" ? "petal" : "dust");
  document.querySelectorAll("button[data-globe-layer]").forEach(x => x.classList.toggle("active", x.dataset.globeLayer === "daynight"));
  rebuildOverlayLabels(); updateCopy(t);
  document.body.dataset.theme = id;
  document.querySelectorAll(".theme-button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.theme === id)));
  $("scene-status").textContent = L().status(copyOf(t).label, renderer.info.render.calls);
  audio.setScene(id);
  if (sceneBooted) audio.whoosh(); else sceneBooted = true;
  if (paused) renderOnce();
}

const baseDistForViewport = () => innerWidth < 700 ? Math.hypot(3.35 - 2.15, 18 - (-1)) : Math.hypot(3.05 - 0.9, 16.2 - (-1));

function updateDynamicPools(dt, time) {
  if (worksPivot && worksCore) {
    if (!orbit.dragging && (Math.abs(worksRot.vy) > 0.0002 || Math.abs(worksRot.vx) > 0.0002)) {
      worksRot.ty += worksRot.vy; worksRot.tx = clamp(worksRot.tx + worksRot.vx, -0.95, 0.95);
      const decay = Math.exp(-dt * 4.5); worksRot.vy *= decay; worksRot.vx *= decay;
    } else if (!orbit.dragging) { worksRot.ty += dt * 0.055; }
    worksRot.y += (worksRot.ty - worksRot.y) * Math.min(1, dt * 10);
    worksRot.x += (worksRot.tx - worksRot.x) * Math.min(1, dt * 10);
    worksPivot.rotation.y = worksRot.y; worksPivot.rotation.x = worksRot.x;
    worksCore.rotation.y += dt * 0.5; worksCore.rotation.x += dt * 0.2;
    for (const node of workNodes) {
      node.hover += ((hoveredWork === node.id ? 1 : 0) - node.hover) * Math.min(1, dt * 9);
      node.group.position.y = node.base.y + Math.sin(time * 0.8 + node.phase) * 0.14;
      node.group.rotation.y += dt * 0.5; node.ring.rotation.z += dt * 0.75;
      node.group.scale.setScalar(1 + 0.22 * node.hover);
      node.core.material.emissiveIntensity = 1.05 + node.hover * 1.2;
      node.glow.material.opacity = 0.62 + node.hover * 0.35 + Math.sin(time * 2 + node.phase) * 0.08;
    }
  }
  for (const s of shocks) {
    if (s.life <= 0) continue; s.life -= dt; const k = 1 - Math.max(0, s.life) / s.maxLife;
    s.sprite.scale.setScalar(s.scale * (0.5 + k * 3.4)); s.sprite.material.opacity = 0.38 * (1 - k) * (1 - k); if (s.life <= 0) s.sprite.visible = false;
  }
  for (const f of flashes) {
    if (f.life <= 0) { if (f.sprite.visible) f.sprite.visible = false; continue; }
    f.life -= dt; const k = Math.max(0, f.life / f.maxLife); f.sprite.material.opacity = 0.4 * Math.pow(k, 1.8); f.sprite.scale.setScalar(f.scale * (1.38 - k * 0.38));
  }
  for (const r of ripples) {
    if (r.life <= 0) { if (r.ring.visible) r.ring.visible = false; continue; }
    r.life -= dt; const k = Math.max(0, r.life / r.maxLife); r.ring.material.opacity = k * k * 0.75; r.ring.scale.setScalar(0.6 + (1 - k) * 4.8);
  }
  for (let i = giftPops.length - 1; i >= 0; i--) {
    const pop = giftPops[i]; pop.life -= dt; const k = 1 - Math.max(0, pop.life) / 0.62;
    pop.obj.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.24); if (pop.life <= 0) { pop.obj.scale.setScalar(1); giftPops.splice(i, 1); }
  }
  if (leafBurst) {
    for (const it of leafBurst.items) {
      if (!it.active) continue; it.life -= dt; if (it.life <= 0) { it.active = false; it.mesh.visible = false; continue; }
      it.vel.y -= 2.9 * dt; it.vel.multiplyScalar(1 - 0.55 * dt); it.mesh.position.addScaledVector(it.vel, dt);
      it.mesh.rotation.x += it.spin.x * dt; it.mesh.rotation.y += it.spin.y * dt; it.mesh.rotation.z += it.spin.z * dt;
      it.mesh.material.opacity = Math.min(1, it.life * 1.6);
    }
  }
  if (trailFx) {
    const accent = new THREE.Color(THEMES[active].accent);
    for (let i = 0; i < trailFx.items.length; i++) {
      const it = trailFx.items[i], p = i * 3;
      if (it.life <= 0 || it.age >= it.life) { trailFx.pos[p + 1] = -100; trailFx.col[p] = trailFx.col[p + 1] = trailFx.col[p + 2] = 0; continue; }
      it.age += dt; it.x += it.vx * dt; it.y += it.vy * dt; it.z += it.vz * dt; it.vy *= (1 - dt * 0.6);
      const fade = Math.max(0, 1 - it.age / it.life);
      trailFx.pos[p] = it.x; trailFx.pos[p + 1] = it.y; trailFx.pos[p + 2] = it.z;
      trailFx.col[p] = accent.r * fade; trailFx.col[p + 1] = accent.g * fade; trailFx.col[p + 2] = accent.b * fade;
    }
    trailFx.geo.attributes.position.needsUpdate = true; trailFx.geo.attributes.color.needsUpdate = true;
  }
}

function updateWorldAnimations(dt, time) {
  if (beamGroup) beamGroup.children.forEach(beam => {
    const u = beam.userData; beam.position.x = u.baseX + Math.sin(time * 0.16 + u.phase) * u.sway;
    beam.rotation.z = u.baseTilt + Math.sin(time * 0.24 + u.phase) * 0.085;
    beam.material.opacity = u.baseOpacity * (0.72 + 0.28 * Math.sin(time * 0.5 + u.phase * 2));
  });
  if (sheenMesh) { sheenMesh.material.opacity = 0.2 + 0.06 * Math.sin(time * 0.9); const ss = 1 + Math.sin(time * 0.6) * 0.04; sheenMesh.scale.set(ss, ss, 1); }
  burstLights.forEach(b => { if (b.intensity > 0) { b.intensity = Math.max(0, b.intensity - dt * 46); b.light.intensity = b.intensity; } });
  targets.forEach(x => { x.obj.position.y += Math.sin(time + x.phase) * x.amp * dt; if (x.obj.rotation) x.obj.rotation.y += dt * 0.08; });
  if (particles) {
    const a = particles.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      let y = a.getY(i) + particleVel[i * 3 + 1] * dt, x = a.getX(i) + (particleVel[i * 3] + wind.x) * dt;
      const top = particleKind === "snow" || particleKind === "petal" ? 11 : 10;
      if (y > top) y = -2; if (y < -2) y = top; if (x > 14) x = -14; if (x < -14) x = 14;
      a.setXYZ(i, x, y, a.getZ(i) + (particleVel[i * 3 + 2] + wind.z * 0.5) * dt);
    }
    a.needsUpdate = true;
  }
  if (treeState && treeState.shake > 0) {
    treeState.shake = Math.max(0, treeState.shake - dt * 1.9);
    treeState.group.rotation.z = Math.sin(time * 32) * 0.045 * treeState.shake;
    treeState.group.rotation.x = Math.cos(time * 27) * 0.02 * treeState.shake;
  }
  if (waterSystem) {
    const attr = waterSystem.geometry.attributes.position, base = waterSystem.base;
    for (let i = 0; i < attr.count; i++) { const p = i * 3, x = base[p], y = base[p + 1]; attr.setZ(i, Math.sin(x * 0.42 + time * 1.45) * 0.115 + Math.cos(y * 0.68 - time * 1.1) * 0.07 + Math.sin((x + y) * 0.24 - time * 0.7) * 0.045); }
    attr.needsUpdate = true; waterSystem.bounce = Math.max(0, waterSystem.bounce - dt * 1.4);
    waterSystem.boat.position.x = waterSystem.baseX + Math.sin(time * 0.34) * 0.42;
    waterSystem.boat.position.y = -0.14 + Math.sin(time * 1.4) * 0.055 + Math.sin(time * 16) * 0.09 * waterSystem.bounce;
    bump("waterTicks");
  }
  if (flagSystem) {
    const attr = flagSystem.geometry.attributes.position, base = flagSystem.base;
    flagBoost = Math.max(0, flagBoost - dt * 0.8); const amp = 1 + flagBoost * 0.9;
    for (let i = 0; i < attr.count; i++) { const p = i * 3, x = base[p], y = base[p + 1], w = Math.max(0, (x + 1.9) / 3.8); attr.setZ(i, Math.sin(time * 2.1 - x * 1.55 + y * 0.52) * 0.26 * w * amp + Math.sin(time * 1.15 - x * 0.65) * 0.09 * w); }
    attr.needsUpdate = true; flagSystem.geometry.computeVertexNormals(); bump("flagTicks");
    flagSystem.stars.forEach(star => { const w = Math.max(0, (star.x + 1.9) / 3.8); star.obj.position.z = 0.06 + Math.sin(time * 2.1 - star.x * 1.55 + star.y * 0.52) * 0.26 * w * amp; });
  }
  spinTargets.forEach(spin => { spin.obj.rotation.z += spin.speed * (gearsState ? 1 + gearsState.boost * 2.6 : 1) * dt; });
  if (gearsState) gearsState.boost = Math.max(0, gearsState.boost - dt * 1.1);
  if (spinTargets.length) bump("gearTicks");
  fallingLeaves.forEach(leaf => {
    const o = leaf.obj; o.position.y -= leaf.speed * dt; o.position.x += (Math.sin(time + leaf.phase) * leaf.drift + mouseTarget.x * 0.12) * dt;
    o.rotation.z += leaf.spin * dt; o.rotation.x += Math.sin(time + leaf.phase) * 0.08 * dt;
    if (o.position.y < -2.2) { o.position.y = 5.8 + Math.random() * 2; o.position.x = leaf.nextX(); o.position.z = 1 + Math.random() * 3; }
  });
  if (fallingLeaves.length) bump("mapleLeafTicks");
  driftTargets.forEach(d => {
    const o = d.obj, phase = time + (d.phase || 0), axis = d.axis || "x";
    if (axis === "rotationZ") o.rotation.z = Math.sin(phase * d.speed) * d.range;
    else if (d.wrap) { o.position.x += d.speed * dt; if (o.position.x > d.range) o.position.x = -d.range; }
    else o.position[axis] = (d.base ?? 0) + Math.sin(phase * d.speed) * d.range;
  });
  if (driftTargets.length) bump("driftTicks");
}

function animate() {
  if (paused) { raf = 0; return; }
  raf = requestAnimationFrame(animate);
  if (document.hidden) return;
  const now = performance.now(); if (now - lastFrame < 1000 / 50) return;
  const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime; lastFrame = now;

  orbit.yaw += (orbit.tYaw - orbit.yaw) * Math.min(1, dt * 9);
  orbit.pitch += (orbit.tPitch - orbit.pitch) * Math.min(1, dt * 9);
  orbit.dist += (orbit.tDist - orbit.dist) * Math.min(1, dt * 8);
  if (!orbit.dragging && active !== "globe" && active !== "works") {
    if (Math.abs(orbit.vYaw) > 0.0003 || Math.abs(orbit.vPitch) > 0.0003) {
      orbit.tYaw += orbit.vYaw; orbit.tPitch = clamp(orbit.tPitch + orbit.vPitch, -0.35, 0.55);
      const decay = Math.exp(-dt * 4.8); orbit.vYaw *= decay; orbit.vPitch *= decay;
    }
  }
  root.rotation.y = active === "globe" || active === "works" ? 0 : orbit.yaw + (orbit.dragging ? 0 : mouseTarget.x * 0.03);
  root.rotation.x = active === "globe" || active === "works" ? 0 : orbit.pitch + (orbit.dragging ? 0 : mouseTarget.y * 0.016);

  const tx = mouseTarget.x * 0.36 + Math.sin(time * 0.28) * 0.14;
  const ty = mouseTarget.y * 0.22 + Math.cos(time * 0.34) * 0.1 + springCam.recoil;
  springCam.vx += ((tx - springCam.x) * 18 - springCam.vx * 8.4) * dt;
  springCam.vy += ((ty - springCam.y) * 18 - springCam.vy * 8.4) * dt;
  springCam.x += springCam.vx * dt; springCam.y += springCam.vy * dt;
  springCam.recoil *= Math.exp(-dt * 5.2);

  if (starField) starField.material.opacity = 0.64 + Math.sin(time * 1.1) * 0.14;
  wind.x *= Math.exp(-dt * 3.2); wind.z *= Math.exp(-dt * 3.2);
  if (fireworksSystem) updateFireworks(dt);
  updateSparkFx(dt, time); updateDiorama(diorama, dt, time, wind);
  updateWorldAnimations(dt, time); updateDynamicPools(dt, time); updateChargeUi();
  const wasTouring = !!(globeState && globeState.tour.active);
  updateGlobeWorld(globeState, dt, time, hoveredWork, orbit.dragging, globeFullscreen);
  if (wasTouring && globeState && !globeState.tour.active) syncGlobeHudButtons();
  positionCamera();

  const reportedYaw = active === "globe" && globeState ? globeState.rotY : active === "works" && worksPivot ? worksRot.y : orbit.yaw;
  const reportedPitch = active === "globe" && globeState ? globeState.rotX : active === "works" && worksPivot ? worksRot.x : orbit.pitch;
  document.body.dataset.camYaw = reportedYaw.toFixed(3);
  document.body.dataset.camPitch = reportedPitch.toFixed(3);
  document.body.dataset.camDist = orbit.dist.toFixed(2);
  updateOverlayLabels();

  renderer.render(scene, camera);
  $("scene-status").textContent = L().status(copyOf(THEMES[active]).label, renderer.info.render.calls);
  if (document.body.dataset.sceneReady !== "true") { document.body.dataset.sceneReady = "true"; hideBoot(); }
  document.body.dataset.drawCalls = String(renderer.info.render.calls);
  const canvas = $("world"); if (canvas) canvas.style.cursor = orbit.dragging ? "grabbing" : (hoveredWork ? "pointer" : "grab");
}

function resize() {
  if (!renderer) return;
  const w = innerWidth, h = innerHeight;
  const glCtx = renderer.getContext?.();
  const isSw = glCtx && /swiftshader|llvmpipe|software/i.test(String(glCtx.getParameter(glCtx.RENDERER) || ""));
  renderer.setSize(w, h, false); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isSw ? 1 : 2));
  camera.aspect = w / h; camera.updateProjectionMatrix();
  const nextBase = baseDistForViewport(), ratio = orbit.tDist / orbit.baseDist;
  orbit.baseDist = nextBase; orbit.tDist = clamp(nextBase * ratio, nextBase * 0.5, nextBase * 1.65); orbit.dist = orbit.tDist;
  if (paused) renderOnce();
}

function exposeDebugApi() {
  window.__hm = {
    project(id) {
      let obj = null;
      if (id === "tree") obj = treeAnchor;
      else if (id === "gift") obj = giftPickables[0]?.children[0] || null;
      else if (id === "globe") obj = globeState?.group || null;
      else {
        const node = workNodes.find(n => n.id === id);
        const mk = globeState?.markers.find(m => m.work.id === id);
        obj = node ? node.hit : (mk ? mk.holder : null);
      }
      if (!obj) return null;
      obj.getWorldPosition(tmpV2); tmpV2.project(camera);
      return { x: (tmpV2.x * 0.5 + 0.5) * innerWidth, y: (-tmpV2.y * 0.5 + 0.5) * innerHeight };
    },
    state() {
      return {
        theme: active,
        yaw: active === "globe" && globeState ? globeState.rotY : active === "works" && worksPivot ? worksRot.y : orbit.yaw,
        pitch: active === "globe" && globeState ? globeState.rotX : active === "works" && worksPivot ? worksRot.x : orbit.pitch,
        dist: orbit.dist,
        globeLayer: globeState ? globeState.layer : null,
        globeZoom: globeState ? globeState.zoom : null,
        globeTilt: globeState ? globeState.camTilt : null,
        globeSurfaceAlt: globeState ? +(camera.position.distanceTo(globeState.center) - globeState.R).toFixed(3) : null,
        globeSolar: globeState ? globeState.solarTimelapse : false,
        globeSolarOffset: globeState ? globeState.solarOffsetHours : 0,
        globeSunDir: globeState?.earthMat?.uniforms?.uSunDir ? globeState.earthMat.uniforms.uSunDir.value.toArray().map(n => +n.toFixed(4)) : null,
        globeTour: globeState ? globeState.tour.active : false,
        globeFullscreen,
        globeOptics: globeState ? getGlobeOptions(globeState) : null,
        globeDetailRenders: globeState ? globeState.detailState.renders : 0,
        globeDetailAlpha: globeState?.earthMat?.uniforms?.uDetailAlpha ? +globeState.earthMat.uniforms.uDetailAlpha.value.toFixed(2) : 0,
        globeProbe: activeProbe,
        works: workNodes.map(n => n.id),
        globe: !!globeState,
        globeMarkers: globeState ? globeState.markers.map(m => m.work.id) : [],
        hovered: hoveredWork, lang,
        sound: audio.state().enabled,
        audio: audio.state(),
        voice: voice ? voice.getState() : null
      };
    },
    setGlobeZoom(z) { return globeState ? setGlobeZoom(globeState, z) : null; },
    flyTo(lat, lon, z, tilt = null) { return globeState ? flyGlobeToLatLon(globeState, lat, lon, z, tilt) : false; },
    probe(lat, lon) { if (!globeState) return false; showGlobeProbe(lat, lon); return true; },
    setGlobeOption(k, v) { if (!globeState) return null; const r = setGlobeOption(globeState, k, v); syncGlobeHudButtons(); return r; },
    applyGlobePreset(id) { if (!globeState) return null; const r = applyGlobeOpticsPreset(globeState, id); syncGlobeHudButtons(); return r; },
    setGlobeFullscreen(on) { toggleGlobeFullscreen(!!on); return globeFullscreen; },
    sound() { return audio.state(); },
    voice() { return voice ? voice.getState() : null; },
    finale() { triggerGrandFinale(); }
  };
}

function applyUrlDeepLinks(params) {
  const voiceParam = params.get("voice");
  if (voiceParam) {
    toggleVoicePanel(true);
    const scope = ["all", "summary2026", "outlook2027", "projects"].includes(voiceParam) ? voiceParam : ALL_CHAPTER_ID;
    setTimeout(() => voice?.play(scope), 450);
  }
  const workParam = params.get("work");
  if (workParam && ALL_WORKS.some(w => w.id === workParam)) {
    setTimeout(() => {
      if (active === "globe" && globeState) flyGlobeToWork(globeState, workParam);
      else if (active === "works") focusWorkInStarMap(workParam);
      openWorkCard(workParam);
    }, 520);
  }
  if (params.get("finale") === "1") setTimeout(() => triggerGrandFinale(), 650);
}

function boot() {
  try {
    glowTexture = createGlowTexture(); leafTexture = createLeafTexture();
    ringTexture = createRingTexture(); beamTexture = createBeamTexture(); sheenTexture = createSheenTexture(); groundFadeTexture = createGroundFadeTexture();
    const params = new URLSearchParams(location.search);
    let savedLang = null; try { savedLang = localStorage.getItem("hm-experience-lang"); } catch {}
    lang = params.get("lang") === "en" || params.get("lang") === "zh" ? params.get("lang") : (savedLang === "en" || savedLang === "zh" ? savedLang : "zh");

    renderer = new THREE.WebGLRenderer({ canvas: $("world"), antialias: true, alpha: false, powerPreference: "high-performance" });
    const bootGl = renderer.getContext?.();
    const bootSw = bootGl && /swiftshader|llvmpipe|software/i.test(String(bootGl.getParameter(bootGl.RENDERER) || ""));
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, bootSw ? 1 : 2));
    renderer.setSize(innerWidth, innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(43, innerWidth / innerHeight, 0.05, 140);
    camera.position.set(0, 3, 15);
    clock = new THREE.Clock();
    orbit.baseDist = baseDistForViewport(); orbit.dist = orbit.tDist = orbit.baseDist;

    voice = createVoiceGuide({ getLang: () => lang, onState: onVoiceState, onError: () => syncVoiceChrome(voice.getState()), onCue: onVoiceCue, onVoicesChange: populateVoiceSelect });
    buildVoiceUi(); buildDock(); exposeDebugApi();

    const requested = params.get("theme");
    if (ORDER.includes(requested)) { auto = false; $("auto-theme").setAttribute("aria-pressed", "false"); setScene(requested); }
    else setScene(selectTheme(new Date()));

    applyUrlDeepLinks(params);

    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced) {
      animate();
    } else {
      paused = true;
      renderOnce();
      document.body.dataset.sceneReady = "true";
      hideBoot();
      $("motion-toggle").setAttribute("aria-pressed", "true");
      refreshChrome();
    }

    addEventListener("resize", resize, { passive: true });
    addEventListener("pointerdown", () => audio.unlock(), { capture: true, passive: true });
    addEventListener("pointerdown", onPointerDown);
    addEventListener("pointermove", onPointerMove, { passive: true });
    addEventListener("pointerup", onPointerUp);
    addEventListener("pointercancel", onPointerUp);
    $("experience")?.addEventListener("dblclick", onDoubleClick);
    $("experience")?.addEventListener("wheel", e => {
      if (e.target?.closest?.(".voice-panel, .work-card, .globe-probe, .globe-optics-panel")) return;
      e.preventDefault();
      if (active === "globe" && globeState) {
        if (globeState.tour.active) { stopGlobeTour(globeState); syncGlobeHudButtons(); }
        const factor = Math.exp(-e.deltaY * 0.00145);
        setGlobeZoom(globeState, globeState.tZoom * factor);
      } else {
        orbit.tDist = clamp(orbit.tDist + e.deltaY * 0.015, orbit.baseDist * 0.5, orbit.baseDist * 1.65);
      }
      if (paused) renderOnce();
    }, { passive: false });
    $("experience")?.addEventListener("contextmenu", e => {
      if (active === "globe" || e.target === $("world")) e.preventDefault();
    });
    $("motion-toggle").addEventListener("click", () => { paused = !paused; $("motion-toggle").setAttribute("aria-pressed", String(paused)); refreshChrome(); if (paused) { cancelAnimationFrame(raf); raf = 0; clock.stop(); } else { clock.start(); lastFrame = 0; if (!raf) animate(); } });
    addEventListener("keydown", e => {
      if (e.key === "Escape") {
        if (!$("work-card-backdrop").hidden) closeWorkCard();
        else if (voicePanelOpen) toggleVoicePanel(false);
        else if (opticsPanelOpen) toggleOpticsPanel(false);
        else if (globeFullscreen) toggleGlobeFullscreen(false);
        else if (activeProbe) hideGlobeProbe();
        return;
      }
      if (active === "globe" && globeState && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName || "")) {
        const k = e.key.toLowerCase();
        if (e.key === "+" || e.key === "=" || e.key === "-") {
          e.preventDefault();
          if (globeState.tour.active) { stopGlobeTour(globeState); syncGlobeHudButtons(); }
          setGlobeZoom(globeState, e.key === "-" ? globeState.tZoom / 1.4 : globeState.tZoom * 1.4);
          if (paused) renderOnce();
          return;
        }
        const step = 0.22 / Math.pow(Math.max(1, globeState.zoom || 1), 0.72);
        if (k === "a" || k === "d" || k === "w" || k === "s") {
          e.preventDefault();
          if (globeState.tour.active) { stopGlobeTour(globeState); syncGlobeHudButtons(); }
          if (k === "a") globeState.tRotY += step;
          if (k === "d") globeState.tRotY -= step;
          if (k === "w") globeState.tRotX = clamp(globeState.tRotX + step * 0.75, -1.55, 1.55);
          if (k === "s") globeState.tRotX = clamp(globeState.tRotX - step * 0.75, -1.55, 1.55);
          if (paused) renderOnce();
          return;
        }
        if (k === "q" || k === "e") {
          e.preventDefault();
          if (globeState.tour.active) stopGlobeTour(globeState);
          globeState.tCamTilt = clamp(globeState.tCamTilt + (k === "e" ? 0.14 : -0.14), 0, 0.95);
          syncGlobeHudButtons();
          if (paused) renderOnce();
          return;
        }
        if (k === "f") {
          e.preventDefault();
          audio.tick(); toggleGlobeFullscreen();
          return;
        }
        if (k === "r") {
          e.preventDefault();
          audio.tick(); resetOrbit();
          if (paused) renderOnce();
          return;
        }
      }
      if (!$("work-card-backdrop").hidden && (e.key === "ArrowLeft" || e.key === "ArrowRight")) { navigateWork(e.key === "ArrowRight" ? 1 : -1); return; }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { const i = ORDER.indexOf(active); auto = false; $("auto-theme").setAttribute("aria-pressed", "false"); setScene(ORDER[(i + (e.key === "ArrowRight" ? 1 : ORDER.length - 1)) % ORDER.length]); }
    });
    $("sound-toggle")?.addEventListener("click", () => { audio.unlock(); audio.toggle(); const s = audio.state(); $("sound-toggle").setAttribute("aria-pressed", String(s.enabled)); $("sound-toggle").textContent = s.enabled ? L().soundOn : L().soundOff; if (s.enabled) audio.tick(); });
    $("work-card-prev")?.addEventListener("click", () => navigateWork(-1));
    $("work-card-next")?.addEventListener("click", () => navigateWork(1));
    $("work-card-close")?.addEventListener("click", closeWorkCard);
    $("work-card-backdrop")?.addEventListener("click", e => { if (e.target === $("work-card-backdrop")) closeWorkCard(); });
    setInterval(() => { if (auto) { const id = selectTheme(new Date()); if (id !== active) setScene(id); else updateCopy(THEMES[id]); } }, 60000);
    document.addEventListener("visibilitychange", () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; clock.stop(); } else if (!paused) { clock.start(); lastFrame = 0; animate(); } });
    addEventListener("pagehide", () => {
      cancelAnimationFrame(raf); raf = 0;
      clearScene();
      if (renderer) {
        try { renderer.dispose(); renderer.forceContextLoss?.(); } catch {}
      }
    });
  } catch (error) {
    console.error("3D scene failed:", error);
    if ($("fallback")) $("fallback").hidden = false; if ($("world")) $("world").hidden = true; if ($("boot")) $("boot").hidden = true;
    refreshChrome(); if ($("scene-status")) $("scene-status").textContent = L().bootFail; document.body.dataset.sceneReady = "fallback";
  }
}

boot();
