import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  CONTINENTS, BIOME_RELIEF_PATCHES, COUNTRY_BORDERS,
  WORLD_MOUNTAIN_RANGES, WORLD_RIVERS, WORLD_LAKES,
  TECTONIC_BOUNDARIES, GEO_LANDMARKS, WORLD_CITIES, CITY_LIGHTS
} from "../src/engines/globe-data.mjs";

const globeJs = await readFile(new URL("../src/engines/globe-world.mjs", import.meta.url), "utf8");
const globeStageTsx = await readFile(new URL("../src/components/GlobeStage.tsx", import.meta.url), "utf8");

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

test("v8 migrated 4K physical globe retains 24x city zoom, dynamic HD vector tile, optics, narrative pulse & disposal", () => {
  assert.match(globeJs, /GLOBE_MAX_ZOOM = 24/);
  assert.match(globeJs, /uBumpMap/);
  assert.match(globeJs, /fbm3/);
  assert.match(globeJs, /ridgedFbm/);
  assert.match(globeJs, /graticuleMask/);
  assert.match(globeJs, /uDetailMap/);
  assert.match(globeJs, /uDetailBump/);
  assert.match(globeJs, /function renderLocalDetailTile/);
  assert.match(globeJs, /export function refreshGlobeDetailTile/);
  assert.match(globeJs, /export const DEFAULT_GLOBE_OPTS/);
  assert.match(globeJs, /export function setGlobeOption/);
  assert.match(globeJs, /export function applyGlobeOpticsPreset/);
  assert.match(globeJs, /export function setGlobeNarrativePulse/);
  assert.match(globeJs, /export function disposeGlobeWorld/);
  assert.doesNotMatch(globeJs, /\.filter\s*=\s*`blur/);
  assert.match(globeJs, /if \(!gs\.solarTimelapse\) \{[\s\S]*uSunDir\.value\.copy\(computeSubsolarDir/);
});

test("GlobeStage.tsx wires React host with wheel/dblclick zoom, right-drag tilt, optics, fullscreen, probe & GPU auto-pause", () => {
  assert.match(globeStageTsx, /addGlobeWorld\(/);
  assert.match(globeStageTsx, /setGlobeNarrativePulse\(/);
  assert.match(globeStageTsx, /disposeGlobeWorld\(/);
  assert.match(globeStageTsx, /IntersectionObserver/);
  assert.match(globeStageTsx, /visibilitychange/);
  assert.match(globeStageTsx, /data-testid="globe-optics-btn"/);
  assert.match(globeStageTsx, /data-testid="globe-fullscreen-btn"/);
  assert.match(globeStageTsx, /data-testid="globe-optics-panel"/);
  assert.match(globeStageTsx, /data-testid="globe-probe-card"/);
  assert.match(globeStageTsx, /data-globe-layer=/);
  assert.match(globeStageTsx, /renderer\.forceContextLoss\?\.\(\)/);
});
