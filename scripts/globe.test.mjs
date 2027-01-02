import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  CONTINENTS, BIOME_RELIEF_PATCHES, COUNTRY_BORDERS,
  WORLD_MOUNTAIN_RANGES, WORLD_RIVERS, WORLD_LAKES,
  TECTONIC_BOUNDARIES, GEO_LANDMARKS, WORLD_CITIES, CITY_LIGHTS
} from "../experience/globe-data.mjs";

const globeJs = await readFile(new URL("../experience/globe-world.mjs", import.meta.url), "utf8");
const sceneJs = await readFile(new URL("../experience/scene.js", import.meta.url), "utf8");
const html = await readFile(new URL("../experience/index.html", import.meta.url), "utf8");

test("globe-data atlas provides rich physical geography and 45+ named cities for deep zoom LOD", () => {
  assert.ok(CONTINENTS.length >= 25);
  assert.ok(BIOME_RELIEF_PATCHES.length >= 10);
  assert.ok(COUNTRY_BORDERS.length >= 30);
  assert.ok(WORLD_MOUNTAIN_RANGES.length >= 15);
  assert.ok(WORLD_RIVERS.length >= 22);
  assert.ok(WORLD_LAKES.length >= 18);
  assert.ok(TECTONIC_BOUNDARIES.length >= 5);
  assert.ok(GEO_LANDMARKS.length >= 12);
  assert.ok(WORLD_CITIES.length >= 45);
  assert.ok(CITY_LIGHTS.length >= 40);

  // Verify Yangtze, Yellow River, Himalayas & major Chinese/world cities exist with valid coordinates
  assert.ok(WORLD_RIVERS.some(r => r.name === "长江"));
  assert.ok(WORLD_RIVERS.some(r => r.name === "黄河"));
  assert.ok(WORLD_MOUNTAIN_RANGES.some(m => m.name === "喜马拉雅山脉"));
  for (const c of WORLD_CITIES) {
    assert.ok(c.name && c.nameEn);
    assert.ok(c.lat >= -90 && c.lat <= 90, `invalid lat for ${c.name}`);
    assert.ok(c.lon >= -180 && c.lon <= 180, `invalid lon for ${c.name}`);
    assert.ok(c.minZoom >= 1.5 && c.minZoom <= 6);
  }
});

test("4K physical globe supports 24x city zoom, fBM bump hillshading, hdtopo, probe, solar timelapse & fly tour", () => {
  assert.match(globeJs, /GLOBE_MAX_ZOOM = 24/);
  assert.match(globeJs, /uBumpMap/);
  assert.match(globeJs, /fbm3/);
  assert.match(globeJs, /reliefN/);
  assert.match(globeJs, /4096/);
  assert.match(globeJs, /METROPOLITAN_CORRIDORS/);
  assert.match(globeJs, /export function vecToLatLon/);
  assert.match(globeJs, /export function findNearestPlace/);
  assert.match(globeJs, /export function getGlobeAltitudeKm/);
  assert.match(globeJs, /export function startGlobeTour/);
  assert.match(globeJs, /export function setGlobeSolarTimelapse/);

  assert.match(html, /data-globe-layer="hdtopo"/);
  assert.match(html, /id="globe-hud"/);
  assert.match(html, /id="globe-zoom-in"/);
  assert.match(html, /id="globe-zoom-out"/);
  assert.match(html, /id="globe-tilt-btn"/);
  assert.match(html, /id="globe-solar-btn"/);
  assert.match(html, /id="globe-tour-btn"/);
  assert.match(html, /id="globe-probe"/);

  assert.match(sceneJs, /function positionCamera/);
  assert.match(sceneJs, /function showGlobeProbe/);
  assert.match(sceneJs, /function raycastEarthLatLon/);
  assert.match(sceneJs, /function onDoubleClick/);
  assert.match(sceneJs, /globe-deep-zoom/);
});

test("scene.js wires wheel/dblclick deep zoom, right-drag horizon tilt, surface probe, HUD tour sync and animate/pagehide cleanup", () => {
  // Wheel + double-click zoom and label exclusion
  assert.match(sceneJs, /addEventListener\("wheel"/);
  assert.match(sceneJs, /setGlobeZoom\(globeState,\s*globeState\.tZoom \* factor\)/);
  assert.match(sceneJs, /addEventListener\("dblclick",\s*onDoubleClick\)/);
  assert.match(sceneJs, /globe-city-label,\s*\.globe-minor-city,\s*\.work-star-label/);

  // Right-drag / Shift horizon tilt + contextmenu suppression + primary-button click guard
  assert.match(sceneJs, /orbit\.tiltDrag = active === "globe" && \(e\.button === 2 \|\| e\.shiftKey\)/);
  assert.match(sceneJs, /addEventListener\("contextmenu"/);
  assert.match(sceneJs, /const isPrimary = e\.pointerType !== "mouse" \|\| orbit\.downButton === 0/);
  assert.match(sceneJs, /const wasClick = isPrimary && orbit\.moved < 7 && !wasTilt/);

  // Surface probe + HUD button event wiring
  assert.match(sceneJs, /const surf = raycastEarthLatLon\(clientX, clientY\)/);
  assert.match(sceneJs, /showGlobeProbe\(surf\.lat, surf\.lon\)/);
  for (const id of [
    "globe-zoom-in", "globe-zoom-out", "globe-tilt-btn", "globe-solar-btn",
    "globe-tour-btn", "globe-probe-close", "globe-probe-zoom", "globe-probe-work"
  ]) {
    assert.ok(sceneJs.includes(`$("${id}")?.addEventListener("click"`), `missing click handler for #${id}`);
  }

  // Tour interruption HUD sync + animate() wiring + pagehide WebGL cleanup
  assert.match(sceneJs, /const wasTouring = !!\(globeState && globeState\.tour\.active\)/);
  assert.match(sceneJs, /updateGlobeWorld\(globeState, dt, time, hoveredWork, orbit\.dragging, globeFullscreen\)/);
  assert.match(sceneJs, /if \(wasTouring && globeState && !globeState\.tour\.active\) syncGlobeHudButtons\(\)/);
  assert.match(sceneJs, /addEventListener\("pagehide"/);
  assert.match(sceneJs, /renderer\.forceContextLoss\?\.\(\)/);
});

test("regression contracts: no blocking canvas blur, solar reset restores uSunDir, mayday gears & label dedup", () => {
  assert.doesNotMatch(globeJs, /\.filter\s*=\s*`blur/);
  assert.match(globeJs, /if \(!gs\.solarTimelapse\) \{[\s\S]*uSunDir\.value\.copy\(computeSubsolarDir/);
  assert.match(sceneJs, /if \(active === "mayday" && gearsState\)/);
  assert.doesNotMatch(sceneJs, /if \(active === "gears" && gearsState\)/);
  assert.match(sceneJs, /if \(e\.detail !== 0\) \{ e\.preventDefault\(\); return; \}/);
  assert.match(sceneJs, /if \(activeProbe && active === "globe" && globeState\) showGlobeProbe/);
  assert.match(sceneJs, /if \(diorama\?\.textures\) diorama\.textures\.forEach/);
  assert.match(sceneJs, /24\u00d7/);
});

test("v7 globe: dynamic HD vector detail tile, granular optics switches & immersive fullscreen", () => {
  // Dynamic viewport-centered HD local vector tile & analytical graticule
  assert.match(globeJs, /uDetailMap/);
  assert.match(globeJs, /uDetailBump/);
  assert.match(globeJs, /function renderLocalDetailTile/);
  assert.match(globeJs, /export function refreshGlobeDetailTile/);
  assert.match(globeJs, /ridgedFbm/);
  assert.match(globeJs, /graticuleMask/);

  // Independent lighting modes & layer optics switches
  assert.match(globeJs, /export const DEFAULT_GLOBE_OPTS/);
  assert.match(globeJs, /export function setGlobeOption/);
  assert.match(globeJs, /export function applyGlobeOpticsPreset/);
  assert.match(globeJs, /uLightingMode/);
  assert.match(globeJs, /uCityLights/);
  assert.match(globeJs, /uAtmoStrength/);
  assert.match(globeJs, /uBorderStrength/);

  // HTML + Scene wiring for fullscreen & optics drawer
  for (const id of ["globe-optics-btn", "globe-optics-panel", "globe-optics-close", "globe-fullscreen-btn", "globe-exit-fs"]) {
    assert.ok(html.includes(`id="${id}"`), `missing #${id} in experience/index.html`);
    assert.ok(sceneJs.includes(`$("${id}")`), `missing #${id} wiring in experience/scene.js`);
  }
  assert.match(sceneJs, /function toggleGlobeFullscreen/);
  assert.match(sceneJs, /function toggleOpticsPanel/);
  assert.match(sceneJs, /globe-fullscreen/);
  assert.match(sceneJs, /button\[data-globe-lighting\]/);
  assert.doesNotMatch(sceneJs, /querySelectorAll\("\[data-globe-lighting\]"\)/);
  assert.doesNotMatch(sceneJs, /querySelectorAll\("\[data-globe-layer\]"\)/);
});
