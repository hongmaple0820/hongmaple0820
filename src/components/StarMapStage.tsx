import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RotateCcw } from "lucide-react";
import {
  addStarMapWorld,
  createGlowTexture,
  disposeStarMapWorld,
  focusWorkInStarMap,
  updateStarMapWorld,
  type StarMapState
} from "@/engines/star-map-world.mjs";
import { useStudio } from "@/context/StudioContext";

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function StarMapStage() {
  const { t, openWorkById } = useStudio();
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const smRef = useRef<StarMapState | null>(null);
  const openWorkRef = useRef(openWorkById);
  const [webglFailed, setWebglFailed] = useState(false);

  openWorkRef.current = openWorkById;

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const labelsBox = labelsRef.current;
    if (!stage || !canvas || !labelsBox) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.14;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 140);
    const root = new THREE.Group();
    scene.add(root);

    scene.add(new THREE.HemisphereLight(0xe4eeff, 0x221b2c, 1.48));
    const keyLight = new THREE.DirectionalLight(0xe6f1ff, 2.4);
    keyLight.position.set(-5, 8, 7);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0xe88b68, 1.25);
    rimLight.position.set(6, 4, -6);
    scene.add(rimLight);

    const glowTex = createGlowTexture();
    const glowSprite = (color: number, scale: number, opacity = 0.72) => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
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

    const starCount = 240;
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const e = (Math.random() - 0.5) * Math.PI * 0.9;
      const r = 46;
      pos[i * 3] = Math.cos(a) * Math.cos(e) * r;
      pos[i * 3 + 1] = Math.sin(e) * r;
      pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe6f1ff,
      size: 0.9,
      map: glowTex,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false
    });
    const starField = new THREE.Points(starGeo, starMat);
    scene.add(starField);

    const mobile = stage.clientWidth < 680;
    const sm = addStarMapWorld({ root, mobile, glowSprite });
    smRef.current = sm;

    labelsBox.replaceChildren();
    const labelEls = sm.nodes.map(node => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `work-star-label${node.isOuter ? " outer" : ""}`;
      btn.dataset.workId = node.id;
      const hex = `#${node.work.accent.toString(16).padStart(6, "0")}`;
      const shortName = node.work.name.split(" · ")[0];
      btn.innerHTML = `<i style="background:${hex};box-shadow:0 0 8px ${hex}"></i><span>${shortName}</span>`;
      btn.addEventListener("click", e => {
        e.stopPropagation();
        focusWorkInStarMap(sm, node.id);
        openWorkRef.current(node.id);
      });
      labelsBox.append(btn);
      return { el: btn, node };
    });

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
    let hoveredWork: string | null = null;
    let inViewport = true;
    let pageVisible = !document.hidden;

    const io = new IntersectionObserver(
      entries => {
        inViewport = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(stage);

    const onVis = () => {
      pageVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVis);

    const drag = { active: false, pointerId: -1, lastX: 0, lastY: 0, moved: 0 };

    const ndcOf = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return new THREE.Vector2(
        ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
      );
    };

    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement)?.closest("button")) return;
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      drag.moved = 0;
      canvas.setPointerCapture(e.pointerId);
    };

    const onMove = (e: PointerEvent) => {
      if (drag.active && e.pointerId === drag.pointerId) {
        const dx = e.clientX - drag.lastX;
        const dy = e.clientY - drag.lastY;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        drag.moved += Math.hypot(dx, dy);
        sm.tRotY += dx * 0.0068;
        sm.tRotX = clamp(sm.tRotX + dy * 0.0052, -1.05, 1.05);
        sm.vRotY = dx * 0.0018;
        sm.vRotX = dy * 0.0014;
        return;
      }
      raycaster.setFromCamera(ndcOf(e.clientX, e.clientY), camera);
      const hits = raycaster.intersectObjects(sm.pickables, false);
      hoveredWork = hits.length ? String(hits[0].object.userData.workId || "") : null;
      canvas.style.cursor = hoveredWork ? "pointer" : "grab";
    };

    const onUp = (e: PointerEvent) => {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      const wasClick = drag.moved < 7;
      drag.active = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      if (wasClick) {
        raycaster.setFromCamera(ndcOf(e.clientX, e.clientY), camera);
        const hits = raycaster.intersectObjects(sm.pickables, false);
        if (hits.length) {
          const id = String(hits[0].object.userData.workId || "");
          if (id) {
            focusWorkInStarMap(sm, id);
            openWorkRef.current(id);
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      sm.tDist = clamp(sm.tDist + (e.deltaY > 0 ? 1.15 : -1.15), sm.minDist, sm.maxDist);
    };

    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    const updateLabels = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      for (const item of labelEls) {
        item.node.group.getWorldPosition(tmpV);
        const zDepth = tmpV.z;
        tmpV.project(camera);
        const sx = (tmpV.x * 0.5 + 0.5) * w;
        const sy = (-tmpV.y * 0.5 + 0.5) * h - 24;
        const visible = sx > 24 && sx < w - 24 && sy > 48 && sy < h - 54;
        if (!visible) {
          item.el.style.opacity = "0";
          item.el.style.pointerEvents = "none";
          continue;
        }
        const depthAlpha = clamp((zDepth + 6.5) / 11, 0.34, 1);
        item.el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
        item.el.style.opacity = hoveredWork === item.node.id ? "1" : depthAlpha.toFixed(2);
        item.el.style.pointerEvents = "auto";
      }
    };

    let rafId = 0;
    let lastT = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!pageVisible || !inViewport) {
        lastT = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;
      elapsed += dt;
      updateStarMapWorld(sm, dt, elapsed, hoveredWork, drag.active);
      starField.rotation.y += dt * 0.01;
      camera.position.set(0, 1.35, sm.dist);
      camera.lookAt(0, 0, 0);
      updateLabels();
      renderer.render(scene, camera);
    };

    camera.position.set(0, 1.35, sm.dist);
    camera.lookAt(0, 0, 0);
    updateLabels();
    renderer.render(scene, camera);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("wheel", onWheel);
      ro.disconnect();
      io.disconnect();
      disposeStarMapWorld(sm);
      starGeo.dispose();
      starMat.dispose();
      glowTex.dispose();
      renderer.dispose();
      smRef.current = null;
    };
  }, []);

  const handleReset = () => {
    const sm = smRef.current;
    if (!sm) return;
    sm.tRotY = 0;
    sm.tRotX = 0.18;
    sm.vRotY = 0;
    sm.vRotX = 0;
    sm.tDist = 13.8;
  };

  return (
    <div ref={stageRef} className="starmap-stage" data-testid="starmap-stage">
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
            aria-label="14-Star Dual-Ring 3D Works Constellation"
          />
          <div ref={labelsRef} className="stage-overlay-labels" />

          <div className="globe-top-hud">
            <div className="hud-group">
              <span className="stage-pill-badge">{t.works.innerOrbit}</span>
              <span className="stage-pill-badge">{t.works.outerOrbit}</span>
            </div>
            <button type="button" className="hud-btn" onClick={handleReset}>
              <RotateCcw size={12} />
              <span>{t.works.resetStarMap}</span>
            </button>
          </div>

          <div className="globe-bottom-hud">
            <div className="stage-hint">{t.works.starHint}</div>
          </div>
        </>
      )}
    </div>
  );
}
