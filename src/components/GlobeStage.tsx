import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  Compass,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  Radio,
  RotateCcw,
  SlidersHorizontal,
  SunMedium,
  X
} from "lucide-react";
import {
  addGlobeWorld,
  applyGlobeOpticsPreset,
  clearGlobeProbe,
  DEFAULT_GLOBE_OPTS,
  disposeGlobeWorld,
  findNearestPlace,
  flyGlobeToLatLon,
  flyGlobeToWork,
  getGlobeAltitudeKm,
  getGlobeOptions,
  GLOBE_MAX_ZOOM,
  GLOBE_MIN_ZOOM,
  globeVec,
  refreshGlobeDetailTile,
  setGlobeLayer,
  setGlobeNarrativePulse,
  setGlobeOption,
  setGlobeProbe,
  setGlobeSolarTimelapse,
  setGlobeZoom,
  startGlobeTour,
  stopGlobeTour,
  updateGlobeWorld,
  vecToLatLon,
  type GlobeLayer,
  type GlobeLighting,
  type GlobeOptions,
  type GlobeState
} from "@/engines/globe-world.mjs";
import { GEO_LANDMARKS, WORLD_CITIES, type WorldCity } from "@/engines/globe-data.mjs";
import { createGlowTexture } from "@/engines/star-map-world.mjs";
import { NOW_LAB } from "@/data/now-data";
import { useStudio } from "@/context/StudioContext";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const HD_LANDMARKS = [
  { id: "hangzhou", labelZh: "杭州 · 脉冲", labelEn: "Hangzhou", lat: 30.27, lon: 120.15, zoom: 6.2 },
  { id: "himalayas", labelZh: "喜马拉雅", labelEn: "Himalayas", lat: 28.0, lon: 86.9, zoom: 5.5 },
  { id: "tokyo", labelZh: "东京", labelEn: "Tokyo", lat: 35.68, lon: 139.69, zoom: 6.5 },
  { id: "alps", labelZh: "阿尔卑斯", labelEn: "Alps", lat: 46.5, lon: 8.2, zoom: 5.5 }
];

interface ProbeInfo {
  lat: number;
  lon: number;
  title: string;
  coords: string;
  meta: string;
  flagshipId: string;
}

export function GlobeStage() {
  const {
    lang,
    t,
    globeFullscreen,
    setGlobeFullscreen,
    globeFocus,
    openWorkById
  } = useStudio();

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);

  const gsRef = useRef<GlobeState | null>(null);
  const langRef = useRef(lang);
  const fsRef = useRef(globeFullscreen);
  const openWorkRef = useRef(openWorkById);

  const [webglFailed, setWebglFailed] = useState(false);
  const [layer, setLayerState] = useState<GlobeLayer>("daynight");
  const [opticsOpen, setOpticsOpen] = useState(false);
  const [opts, setOpts] = useState<GlobeOptions>({ ...DEFAULT_GLOBE_OPTS });
  const [zoomText, setZoomText] = useState("1.0× · 全球");
  const [tilted, setTilted] = useState(false);
  const [solar, setSolar] = useState(false);
  const [touring, setTouring] = useState(false);
  const [probe, setProbe] = useState<ProbeInfo | null>(null);

  langRef.current = lang;
  fsRef.current = globeFullscreen;
  openWorkRef.current = openWorkById;

  const formatProbe = useCallback((lat: number, lon: number, customPlace?: WorldCity | null): ProbeInfo => {
    const gs = gsRef.current;
    const nearest = findNearestPlace(lat, lon);
    const now = new Date();
    const utcH = now.getUTCHours() + now.getUTCMinutes() / 60 + (gs?.solarOffsetHours || 0);
    const localH = (((utcH + lon / 15) % 24) + 24) % 24;
    const hh = String(Math.floor(localH)).padStart(2, "0");
    const mm = String(Math.floor((localH % 1) * 60)).padStart(2, "0");
    const latStr = `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? "N" : "S"}`;
    const lonStr = `${Math.abs(lon).toFixed(2)}°${lon >= 0 ? "E" : "W"}`;
    const zh = langRef.current === "zh";
    const title = customPlace
      ? (zh ? customPlace.name : customPlace.nameEn)
      : nearest && nearest.km <= 320
        ? (zh ? `${nearest.name}${nearest.region ? ` · ${nearest.region}` : ""}` : nearest.nameEn)
        : (zh ? "地表坐标探测" : "Surface Probe");
    const nearTxt = nearest
      ? (zh ? `距 ${nearest.name} 约 ${nearest.km} km` : `${nearest.km} km to ${nearest.nameEn}`)
      : "";
    return {
      lat,
      lon,
      title,
      coords: `${latStr} · ${lonStr}`,
      meta: zh
        ? `地方太阳时 ${hh}:${mm}${nearTxt ? ` · ${nearTxt}` : ""}`
        : `Solar time ${hh}:${mm}${nearTxt ? ` · ${nearTxt}` : ""}`,
      flagshipId: nearest && nearest.km <= 220 && nearest.flagshipId ? nearest.flagshipId : ""
    };
  }, []);

  const showProbe = useCallback((lat: number, lon: number, customPlace?: WorldCity | null) => {
    const gs = gsRef.current;
    if (!gs) return;
    setGlobeProbe(gs, lat, lon);
    setProbe(formatProbe(lat, lon, customPlace));
  }, [formatProbe]);

  const hideProbe = useCallback(() => {
    clearGlobeProbe(gsRef.current);
    setProbe(null);
  }, []);

  // Main WebGL lifecycle
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const labelsBox = labelsRef.current;
    if (!stage || !canvas || !labelsBox) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 140);
    const root = new THREE.Group();
    scene.add(root);

    scene.add(new THREE.HemisphereLight(0xe4eeff, 0x221b2c, 1.45));
    const keyLight = new THREE.DirectionalLight(0xe5f0ff, 2.65);
    keyLight.position.set(-5, 9, 7);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x74c2ff, 1.2);
    rimLight.position.set(-6.5, 4.5, -6);
    scene.add(rimLight);
    const fillLight = new THREE.DirectionalLight(0xa4ccff, 0.6);
    fillLight.position.set(5.5, 3.2, 6.2);
    scene.add(fillLight);

    const glowTexture = createGlowTexture();
    const glowSprite = (color: number, scale: number, opacity = 0.72) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTexture,
          color,
          transparent: true,
          opacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false
        })
      );
      s.scale.set(scale, scale, 1);
      return s;
    };

    // Subtle deep-space starfield
    const starCount = 220;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const e = (Math.random() - 0.5) * Math.PI * 0.9;
      const r = 46;
      starPos[i * 3] = Math.cos(a) * Math.cos(e) * r;
      starPos[i * 3 + 1] = Math.sin(e) * r;
      starPos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xdbeafe,
      size: 0.95,
      map: glowTexture,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    const workPickables: THREE.Object3D[] = [];
    const gs = addGlobeWorld({
      root,
      renderer,
      theme: { leaf: 0x74c2ff, leaf2: 0xe68462, accent: 0xe5f0ff },
      workPickables,
      glowSprite,
      centered: true,
      radius: window.innerWidth < 700 ? 2.85 : 3.35
    });
    gsRef.current = gs;

    // Activate personal narrative pulse at Hangzhou (UTC+8 active build anchor)
    setGlobeNarrativePulse(gs, NOW_LAB.lat, NOW_LAB.lon, NOW_LAB.locationZh);

    // Build projected DOM labels
    labelsBox.replaceChildren();
    const cityLabelEls: Array<{ el: HTMLButtonElement; mk: GlobeState["markers"][number] }> = [];
    const geoLabelEls: Array<{ el: HTMLSpanElement; lm: (typeof GEO_LANDMARKS)[number]; localPos: THREE.Vector3 }> = [];
    const minorCityEls: Array<{ el: HTMLButtonElement; city: WorldCity; localPos: THREE.Vector3 }> = [];

    for (const mk of gs.markers) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "globe-city-label";
      btn.dataset.workId = mk.work.id;
      btn.addEventListener("click", e => {
        e.stopPropagation();
        stopGlobeTour(gs);
        setTouring(false);
        flyGlobeToWork(gs, mk.work.id, Math.max(gs.tZoom, 3.6));
        openWorkRef.current(mk.work.id);
      });
      labelsBox.append(btn);
      cityLabelEls.push({ el: btn, mk });
    }

    for (const lm of GEO_LANDMARKS) {
      const span = document.createElement("span");
      span.className = `globe-geo-label ${lm.kind}`;
      span.style.opacity = "0";
      labelsBox.append(span);
      geoLabelEls.push({ el: span, lm, localPos: globeVec(lm.lat, lm.lon, gs.R * 1.012) });
    }

    for (const c of WORLD_CITIES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "globe-minor-city";
      btn.style.opacity = "0";
      btn.style.pointerEvents = "none";
      btn.addEventListener("click", e => {
        e.stopPropagation();
        stopGlobeTour(gs);
        setTouring(false);
        flyGlobeToLatLon(gs, c.lat, c.lon, Math.min(GLOBE_MAX_ZOOM, Math.max(6.4, gs.tZoom)), 0.22);
        showProbe(c.lat, c.lon, c);
      });
      labelsBox.append(btn);
      minorCityEls.push({ el: btn, city: c, localPos: globeVec(c.lat, c.lon, gs.R * 1.01) });
    }

    const syncLabelText = () => {
      const zh = langRef.current === "zh";
      const compact = stage.clientWidth < 520;
      for (const it of cityLabelEls) {
        const cityName = zh ? it.mk.m.city : it.mk.m.cityEn;
        it.el.textContent = compact ? cityName : `${cityName} · ${it.mk.work.name.split(" ")[0]}`;
      }
      for (const it of geoLabelEls) {
        it.el.textContent = zh ? it.lm.text : it.lm.textEn;
      }
      for (const it of minorCityEls) {
        it.el.textContent = zh ? it.city.name : it.city.nameEn;
      }
    };
    syncLabelText();

    const resize = () => {
      const w = Math.max(1, stage.clientWidth);
      const h = Math.max(1, stage.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    const raycaster = new THREE.Raycaster();
    const tmpV = new THREE.Vector3();
    const tmpV2 = new THREE.Vector3();
    let hoveredWork: string | null = null;
    let inViewport = true;
    let pageVisible = !document.hidden;
    let lastZoomBadge = "";

    const io = new IntersectionObserver(
      entries => {
        inViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(stage);

    const onVisChange = () => {
      pageVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisChange);

    // Pointer interaction state
    const drag = {
      active: false,
      tilt: false,
      pointerId: -1,
      downButton: 0,
      lastX: 0,
      lastY: 0,
      moved: 0
    };

    const ndcOf = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return new THREE.Vector2(
        ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
      );
    };

    const raycastEarthLatLon = (clientX: number, clientY: number) => {
      raycaster.setFromCamera(ndcOf(clientX, clientY), camera);
      const hits = raycaster.intersectObject(gs.earth, false);
      if (!hits.length) return null;
      const local = gs.spin.worldToLocal(hits[0].point.clone());
      return vecToLatLon(local);
    };

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement)?.closest("button, .optics-panel, .probe-card")) return;
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.downButton = e.button;
      drag.tilt = e.button === 2 || e.shiftKey;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.moved = 0;
      canvas.setPointerCapture(e.pointerId);
      if (gs.tour.active) {
        stopGlobeTour(gs);
        setTouring(false);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (drag.active && e.pointerId === drag.pointerId) {
        const dx = e.clientX - drag.lastX;
        const dy = e.clientY - drag.lastY;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        drag.moved += Math.hypot(dx, dy);

        if (drag.tilt) {
          gs.tCamTilt = clamp(gs.tCamTilt + dy * 0.0045, 0, 0.92);
          setTilted(gs.tCamTilt > 0.12);
        } else {
          const speedScale = 1 / Math.pow(Math.max(1, gs.zoom), 0.78);
          gs.tRotY += dx * 0.0068 * speedScale;
          gs.tRotX = clamp(gs.tRotX + dy * 0.0056 * speedScale, -1.52, 1.52);
          gs.vRotY = dx * 0.0018 * speedScale;
          gs.vRotX = dy * 0.0014 * speedScale;
        }
        return;
      }

      raycaster.setFromCamera(ndcOf(e.clientX, e.clientY), camera);
      const hits = raycaster.intersectObjects(workPickables, false);
      hoveredWork = hits.length ? String(hits[0].object.userData.workId || "") : null;
      canvas.style.cursor = hoveredWork ? "pointer" : "grab";
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      const wasClick = (e.pointerType !== "mouse" || drag.downButton === 0) && drag.moved < 7 && !drag.tilt;
      drag.active = false;
      drag.tilt = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }

      if (wasClick) {
        raycaster.setFromCamera(ndcOf(e.clientX, e.clientY), camera);
        const workHits = raycaster.intersectObjects(workPickables, false);
        if (workHits.length) {
          const id = String(workHits[0].object.userData.workId || "");
          if (id) {
            flyGlobeToWork(gs, id, Math.max(gs.tZoom, 3.6));
            openWorkRef.current(id);
            return;
          }
        }
        const surf = raycastEarthLatLon(e.clientX, e.clientY);
        if (surf) showProbe(surf.lat, surf.lon);
      }
    };

    const onWheel = (e: WheelEvent) => {
      // In embedded mode, require ctrl/meta or fullscreen or zoom already > 1.05, OR allow direct wheel zoom on stage
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      setGlobeZoom(gs, gs.tZoom * factor);
    };

    const onDblClick = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.closest(".globe-city-label, .globe-minor-city, button")) return;
      const surf = raycastEarthLatLon(e.clientX, e.clientY);
      if (surf) {
        flyGlobeToLatLon(gs, surf.lat, surf.lon, Math.min(GLOBE_MAX_ZOOM, Math.max(gs.tZoom * 2.1, 3.8)));
      } else {
        setGlobeZoom(gs, gs.tZoom * 1.8);
      }
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointercancel", onPointerUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    canvas.addEventListener("dblclick", onDblClick);
    canvas.addEventListener("contextmenu", onContextMenu);

    const positionCamera = () => {
      const z = clamp(gs.zoom || 1, GLOBE_MIN_ZOOM, GLOBE_MAX_ZOOM);
      const c = gs.center;
      const baseDist = stage.clientWidth < 520 ? 13.8 : 13.2;
      const fsDistScale = THREE.MathUtils.lerp(1.0, 0.9, gs.fullscreenBlend || 0);
      const surfaceAlt = (baseDist * fsDistScale - gs.R) / Math.pow(z, 1.18);
      const alt = Math.max(0.32, surfaceAlt);
      const tiltAng = clamp(gs.camTilt || 0, 0, 0.95);

      const camZ = c.z + gs.R + alt * Math.cos(tiltAng);
      const camY = c.y - alt * Math.sin(tiltAng);
      const horizonLookLift = Math.sin(tiltAng) * Math.min(gs.R * 0.38, alt * 0.95 + gs.R * 0.14);

      camera.position.set(c.x, camY, camZ);
      camera.lookAt(c.x, c.y + horizonLookLift, c.z + gs.R * Math.min(1, (z - 1) * 0.45) * 0.65);

      const zh = langRef.current === "zh";
      const tier = z >= 6.5
        ? (zh ? "城市特写" : "CITY")
        : z >= 3.4
          ? (zh ? "流域" : "REGION")
          : z >= 1.75
            ? (zh ? "山川" : "TERRAIN")
            : (zh ? "全球" : "GLOBAL");
      const altKm = getGlobeAltitudeKm(z);
      const nextText = z >= 2.2 ? `${z.toFixed(1)}× · ${tier} · ${altKm}km` : `${z.toFixed(1)}× · ${tier}`;
      if (nextText !== lastZoomBadge) {
        lastZoomBadge = nextText;
        setZoomText(nextText);
      }
    };

    const updateLabels = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!gs.opts.labels) {
        for (const it of cityLabelEls) { it.el.style.opacity = "0"; it.el.style.pointerEvents = "none"; }
        for (const it of geoLabelEls) { it.el.style.opacity = "0"; }
        for (const it of minorCityEls) { it.el.style.opacity = "0"; it.el.style.pointerEvents = "none"; }
        return;
      }

      gs.group.getWorldPosition(tmpV2);
      const z = gs.zoom || 1;
      const occupied: Array<{ x: number; y: number }> = [];

      for (const item of cityLabelEls) {
        item.mk.holder.getWorldPosition(tmpV);
        const normal = tmpV.clone().sub(tmpV2).normalize();
        const toCam = camera.position.clone().sub(tmpV).normalize();
        if (normal.dot(toCam) <= 0.18) {
          item.el.style.opacity = "0";
          item.el.style.pointerEvents = "none";
          continue;
        }
        tmpV.project(camera);
        const sx = (tmpV.x * 0.5 + 0.5) * w;
        const sy = (-tmpV.y * 0.5 + 0.5) * h - 18;
        if (sx < 36 || sx > w - 36 || sy < 54 || sy > h - 76) {
          item.el.style.opacity = "0";
          item.el.style.pointerEvents = "none";
          continue;
        }
        if (occupied.some(o => Math.abs(o.x - sx) < 92 && Math.abs(o.y - sy) < 26)) {
          item.el.style.opacity = "0";
          item.el.style.pointerEvents = "none";
          continue;
        }
        occupied.push({ x: sx, y: sy });
        item.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
        item.el.style.opacity = hoveredWork === item.mk.work.id ? "1" : "0.92";
        item.el.style.pointerEvents = "auto";
      }

      const isTopo = gs.layer === "hdtopo";
      for (const item of geoLabelEls) {
        const threshold = isTopo ? Math.max(1.25, item.lm.minZoom - 0.55) : item.lm.minZoom;
        if (z < threshold) { item.el.style.opacity = "0"; continue; }
        tmpV.copy(item.localPos);
        gs.spin.localToWorld(tmpV);
        const normal = tmpV.clone().sub(tmpV2).normalize();
        const toCam = camera.position.clone().sub(tmpV).normalize();
        if (normal.dot(toCam) <= 0.25) { item.el.style.opacity = "0"; continue; }
        tmpV.project(camera);
        const sx = (tmpV.x * 0.5 + 0.5) * w;
        const sy = (-tmpV.y * 0.5 + 0.5) * h;
        if (sx < 36 || sx > w - 36 || sy < 58 || sy > h - 84) { item.el.style.opacity = "0"; continue; }
        if (occupied.some(o => Math.abs(o.x - sx) < 88 && Math.abs(o.y - sy) < 24)) { item.el.style.opacity = "0"; continue; }
        occupied.push({ x: sx, y: sy });
        const alpha = clamp((z - threshold) * 1.3 + 0.35, 0, 0.86);
        item.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
        item.el.style.opacity = alpha.toFixed(2);
      }

      let shownMinor = 0;
      const maxMinor = w < 520 ? 8 : 20;
      for (const item of minorCityEls) {
        const threshold = isTopo ? Math.max(1.5, item.city.minZoom - 0.35) : item.city.minZoom;
        if (z < threshold || shownMinor >= maxMinor) {
          item.el.style.opacity = "0";
          item.el.style.pointerEvents = "none";
          continue;
        }
        tmpV.copy(item.localPos);
        gs.spin.localToWorld(tmpV);
        const normal = tmpV.clone().sub(tmpV2).normalize();
        const toCam = camera.position.clone().sub(tmpV).normalize();
        if (normal.dot(toCam) <= 0.24) {
          item.el.style.opacity = "0";
          item.el.style.pointerEvents = "none";
          continue;
        }
        tmpV.project(camera);
        const sx = (tmpV.x * 0.5 + 0.5) * w;
        const sy = (-tmpV.y * 0.5 + 0.5) * h;
        if (sx < 36 || sx > w - 36 || sy < 58 || sy > h - 84) {
          item.el.style.opacity = "0";
          item.el.style.pointerEvents = "none";
          continue;
        }
        if (occupied.some(o => Math.abs(o.x - sx) < 78 && Math.abs(o.y - sy) < 22)) {
          item.el.style.opacity = "0";
          item.el.style.pointerEvents = "none";
          continue;
        }
        occupied.push({ x: sx, y: sy });
        shownMinor++;
        const alpha = clamp((z - threshold) * 1.2 + 0.45, 0, 0.92);
        item.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
        item.el.style.opacity = alpha.toFixed(2);
        item.el.style.pointerEvents = "auto";
      }
    };

    let rafId = 0;
    let lastT = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!pageVisible || (!inViewport && !fsRef.current)) {
        lastT = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      elapsed += dt;

      const wasTouring = gs.tour.active;
      updateGlobeWorld(gs, dt, elapsed, hoveredWork, drag.active, fsRef.current);
      if (wasTouring && !gs.tour.active) setTouring(false);

      starField.rotation.y += dt * 0.008;
      positionCamera();
      updateLabels();
      renderer.render(scene, camera);
    };

    // Initial synchronous draw so first frame is crisp immediately
    refreshGlobeDetailTile(gs, true);
    positionCamera();
    updateLabels();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);

    const onLangEvent = () => syncLabelText();
    window.addEventListener("hm:lang", onLangEvent);

    const onPageHide = () => {
      cancelAnimationFrame(rafId);
      renderer.forceContextLoss?.();
    };
    window.addEventListener("pagehide", onPageHide);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("hm:lang", onLangEvent);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisChange);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointercancel", onPointerUp);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("dblclick", onDblClick);
      canvas.removeEventListener("contextmenu", onContextMenu);
      ro.disconnect();
      io.disconnect();
      disposeGlobeWorld(gs);
      starGeo.dispose();
      starMat.dispose();
      glowTexture.dispose();
      renderer.dispose();
      gsRef.current = null;
    };
  }, [showProbe]);

  // Sync label text when language changes
  useEffect(() => {
    window.dispatchEvent(new Event("hm:lang"));
  }, [lang]);

  // Handle external globe focus requests (from Now/Lab bar, Work drawer, Command Palette)
  useEffect(() => {
    if (!globeFocus || !gsRef.current) return;
    stopGlobeTour(gsRef.current);
    setTouring(false);
    flyGlobeToLatLon(gsRef.current, globeFocus.lat, globeFocus.lon, globeFocus.zoom ?? 4.6, 0.22);
    showProbe(globeFocus.lat, globeFocus.lon);
  }, [globeFocus, showProbe]);

  // Trigger resize cleanly when fullscreen toggles
  useEffect(() => {
    const id = setTimeout(() => window.dispatchEvent(new Event("resize")), 40);
    return () => clearTimeout(id);
  }, [globeFullscreen]);

  const handleLayer = (next: GlobeLayer) => {
    setGlobeLayer(gsRef.current, next);
    setLayerState(next);
    setOpts(getGlobeOptions(gsRef.current));
  };

  const handleLighting = (mode: GlobeLighting) => {
    setGlobeOption(gsRef.current, "lighting", mode);
    setOpts(getGlobeOptions(gsRef.current));
  };

  const handleToggleOpt = (key: Exclude<keyof GlobeOptions, "lighting">) => {
    const nextVal = !opts[key];
    setGlobeOption(gsRef.current, key, nextVal);
    setOpts(getGlobeOptions(gsRef.current));
  };

  const handlePreset = (preset: "clean-hd" | "night-glow" | "balanced") => {
    applyGlobeOpticsPreset(gsRef.current, preset);
    setOpts(getGlobeOptions(gsRef.current));
  };

  const handleReset = () => {
    const gs = gsRef.current;
    if (!gs) return;
    stopGlobeTour(gs);
    setTouring(false);
    setGlobeSolarTimelapse(gs, false);
    setSolar(false);
    gs.tZoom = 1.0;
    gs.tCamTilt = 0;
    setTilted(false);
    gs.tRotY = THREE.MathUtils.degToRad(-112 - 90);
    gs.tRotX = 0.36;
    gs.flying = true;
    hideProbe();
  };

  const handleToggleTour = () => {
    const gs = gsRef.current;
    if (!gs) return;
    if (touring) {
      stopGlobeTour(gs);
      setTouring(false);
    } else {
      startGlobeTour(gs);
      setTouring(true);
    }
  };

  const handleToggleSolar = () => {
    const next = !solar;
    setGlobeSolarTimelapse(gsRef.current, next);
    setSolar(next);
  };

  const handleToggleTilt = () => {
    const gs = gsRef.current;
    if (!gs) return;
    const next = !tilted;
    gs.tCamTilt = next ? 0.56 : 0;
    setTilted(next);
  };

  const handleLocatePulse = () => {
    const gs = gsRef.current;
    if (!gs) return;
    stopGlobeTour(gs);
    setTouring(false);
    flyGlobeToLatLon(gs, NOW_LAB.lat, NOW_LAB.lon, 5.2, 0.25);
    showProbe(NOW_LAB.lat, NOW_LAB.lon);
  };

  return (
    <div
      ref={stageRef}
      className={`globe-stage${globeFullscreen ? " fullscreen" : ""}`}
      data-testid="globe-stage"
      data-fullscreen={globeFullscreen ? "true" : "false"}
    >
      {webglFailed ? (
        <div className="webgl-fallback">
          <div>
            <h3>{t.globe.fallbackTitle}</h3>
            <p style={{ color: "#94a3b8", fontSize: 14 }}>{t.globe.fallbackDesc}</p>
          </div>
        </div>
      ) : (
        <>
          <canvas
            ref={canvasRef}
            className="stage-canvas"
            aria-label="HongMaple 4K Physical Interactive 3D Earth Globe"
          />
          <div ref={labelsRef} className="stage-overlay-labels" />

          <div className="globe-top-hud">
            <div className="globe-badge-stack">
              <span className="stage-pill-badge">{t.globe.badge}</span>
              <button type="button" className="narrative-chip" onClick={handleLocatePulse}>
                <Radio size={11} aria-hidden="true" />
                <span>
                  {t.globe.narrativeHint} · {lang === "zh" ? NOW_LAB.locationZh : NOW_LAB.locationEn}
                </span>
              </button>
            </div>

            <div className="stage-top-actions">
              <button
                type="button"
                className={`hud-btn${opticsOpen ? " active" : ""}`}
                onClick={() => setOpticsOpen(prev => !prev)}
                aria-expanded={opticsOpen}
                data-testid="globe-optics-btn"
              >
                <SlidersHorizontal size={13} aria-hidden="true" />
                <span>{t.globe.optics}</span>
              </button>
              <button
                type="button"
                className={`hud-btn${globeFullscreen ? " active" : ""}`}
                onClick={() => setGlobeFullscreen(prev => !prev)}
                data-testid="globe-fullscreen-btn"
              >
                {globeFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
                <span>{globeFullscreen ? t.globe.exitFullscreen : t.globe.fullscreen}</span>
              </button>
            </div>
          </div>

          {opticsOpen && (
            <aside className="optics-panel" data-testid="globe-optics-panel" aria-label={t.globe.opticsPanel.title}>
              <div className="optics-head">
                <div>
                  <p className="optics-kicker">{t.globe.opticsPanel.kicker}</p>
                  <strong style={{ fontSize: 14 }}>{t.globe.opticsPanel.title}</strong>
                </div>
                <button type="button" className="hud-btn" onClick={() => setOpticsOpen(false)} aria-label="Close optics panel">
                  <X size={13} />
                </button>
              </div>

              <div className="optics-section">
                <span className="optics-label">{t.globe.opticsPanel.lighting}</span>
                <div className="optics-row">
                  {(["daynight", "daylight", "night"] as GlobeLighting[]).map(mode => (
                    <button
                      key={mode}
                      type="button"
                      className={`optics-chip${opts.lighting === mode ? " active" : ""}`}
                      onClick={() => handleLighting(mode)}
                    >
                      {t.globe.opticsPanel[mode]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="optics-section">
                <span className="optics-label">{t.globe.opticsPanel.switches}</span>
                <div className="optics-grid">
                  {(["lights", "clouds", "atmosphere", "orbits", "labels", "borders"] as const).map(key => (
                    <button
                      key={key}
                      type="button"
                      className={`optics-chip${opts[key] ? " active" : ""}`}
                      onClick={() => handleToggleOpt(key)}
                    >
                      {t.globe.opticsPanel[key]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="optics-section">
                <span className="optics-label">{t.globe.opticsPanel.presets}</span>
                <div className="optics-row">
                  <button type="button" className="optics-chip" onClick={() => handlePreset("clean-hd")}>
                    {t.globe.opticsPanel.cleanHd}
                  </button>
                  <button type="button" className="optics-chip" onClick={() => handlePreset("night-glow")}>
                    {t.globe.opticsPanel.nightGlow}
                  </button>
                  <button type="button" className="optics-chip" onClick={() => handlePreset("balanced")}>
                    {t.globe.opticsPanel.balanced}
                  </button>
                </div>
              </div>

              <div className="optics-section">
                <span className="optics-label">{t.globe.opticsPanel.landmarks}</span>
                <div className="optics-grid">
                  {HD_LANDMARKS.map(lm => (
                    <button
                      key={lm.id}
                      type="button"
                      className="optics-chip"
                      onClick={() => {
                        stopGlobeTour(gsRef.current);
                        setTouring(false);
                        flyGlobeToLatLon(gsRef.current, lm.lat, lm.lon, lm.zoom, 0.25);
                        showProbe(lm.lat, lm.lon);
                      }}
                    >
                      {lang === "zh" ? lm.labelZh : lm.labelEn}
                    </button>
                  ))}
                </div>
              </div>
            </aside>
          )}

          {probe && (
            <div className="probe-card" data-testid="globe-probe-card">
              <div className="probe-head">
                <strong style={{ fontSize: 13.5 }}>{probe.title}</strong>
                <button type="button" className="hud-btn" onClick={hideProbe} aria-label="Close probe">
                  <X size={12} />
                </button>
              </div>
              <p className="probe-coords">{probe.coords}</p>
              <p className="probe-meta">{probe.meta}</p>
              <div className="probe-actions">
                <button
                  type="button"
                  className="hud-btn active"
                  onClick={() => flyGlobeToLatLon(gsRef.current, probe.lat, probe.lon, Math.min(GLOBE_MAX_ZOOM, 8.5), 0.28)}
                >
                  {t.globe.probe.zoomIn}
                </button>
                {probe.flagshipId && (
                  <button
                    type="button"
                    className="hud-btn"
                    onClick={() => openWorkById(probe.flagshipId)}
                  >
                    {t.globe.probe.openWork}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="globe-bottom-hud">
            <div className="globe-control-row">
              <div className="hud-group" role="group" aria-label="Globe layers">
                {(["daynight", "hdtopo", "orbits", "wind"] as GlobeLayer[]).map(id => (
                  <button
                    key={id}
                    type="button"
                    className={`hud-btn${layer === id ? " active" : ""}`}
                    data-globe-layer={id}
                    onClick={() => handleLayer(id)}
                  >
                    {t.globe.layers[id]}
                  </button>
                ))}
              </div>

              <div className="hud-group">
                <button
                  type="button"
                  className="hud-btn"
                  aria-label="Zoom out"
                  onClick={() => setGlobeZoom(gsRef.current, (gsRef.current?.tZoom || 1) / 1.45)}
                >
                  <Minus size={12} />
                </button>
                <span className="zoom-readout" data-testid="globe-zoom-readout">{zoomText}</span>
                <button
                  type="button"
                  className="hud-btn"
                  aria-label="Zoom in"
                  onClick={() => setGlobeZoom(gsRef.current, (gsRef.current?.tZoom || 1) * 1.45)}
                >
                  <Plus size={12} />
                </button>
                <button type="button" className={`hud-btn${tilted ? " active" : ""}`} onClick={handleToggleTilt}>
                  <Compass size={12} />
                  <span>{t.globe.tilt}</span>
                </button>
                <button type="button" className={`hud-btn${solar ? " active" : ""}`} onClick={handleToggleSolar}>
                  <SunMedium size={12} />
                  <span>{t.globe.solar}</span>
                </button>
                <button type="button" className={`hud-btn${touring ? " active" : ""}`} onClick={handleToggleTour}>
                  <Navigation size={12} />
                  <span>{touring ? t.globe.stopTour : t.globe.tour}</span>
                </button>
                <button type="button" className="hud-btn" onClick={handleReset} aria-label={t.globe.reset}>
                  <RotateCcw size={12} />
                </button>
              </div>
            </div>

            <div className="stage-hint">{t.globe.hint}</div>
          </div>
        </>
      )}
    </div>
  );
}
