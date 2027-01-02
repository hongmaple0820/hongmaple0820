import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import { WORKS, ONLINE_WORKS, ALL_WORKS } from "../experience/works-data.mjs";

const html = await readFile(new URL("../experience/index.html", import.meta.url), "utf8");
const js = await readFile(new URL("../experience/scene.js", import.meta.url), "utf8");
const builders = await readFile(new URL("../experience/seasonal-builders.mjs", import.meta.url), "utf8");
const globeJs = await readFile(new URL("../experience/globe-world.mjs", import.meta.url), "utf8");
const dioramasJs = await readFile(new URL("../experience/dioramas.mjs", import.meta.url), "utf8");
const audioJs = await readFile(new URL("../experience/audio.mjs", import.meta.url), "utf8");
const voiceJs = await readFile(new URL("../experience/voice.mjs", import.meta.url), "utf8");
const briefingJs = await readFile(new URL("../experience/briefing-data.mjs", import.meta.url), "utf8");
const css = await readFile(new URL("../experience/styles.css", import.meta.url), "utf8");
const readme = await readFile(new URL("../README.md", import.meta.url), "utf8");

test("experience ships a self-hosted Three.js module with zero external CDN", () => {
  assert.match(html, /three\.module(\.min)?\.js/);
  assert.doesNotMatch(html, /jsdelivr|unpkg|cdnjs|fonts\.googleapis/);
  assert.match(html, /<canvas id="world"/);
  assert.match(html, /aria-label=/);
  const vendor = new URL("../experience/vendor/three.module.min.js", import.meta.url);
  assert.ok(existsSync(vendor) && statSync(vendor).size > 200000);
});

test("all eleven 3D worlds are registered and use shared calendar countdowns", () => {
  for (const key of ["maple", "globe", "newyear", "christmas", "spring", "lantern", "mayday", "dragonboat", "midautumn", "national", "works"]) {
    assert.match(js, new RegExp(key + ":\\s*\\{"));
  }
  assert.match(js, /from "\.\/calendar\.mjs"/);
  assert.match(js, /getFestivalCountdown\(active/);
  assert.match(js, /selectTheme\(new Date\(\)\)/);
});

test("cinema fireworks use 2400 spark pool, velocity trail lines and Grand Finale", () => {
  assert.match(js, /MAX_SPARK_CAPACITY/);
  assert.match(js, /THREE\.LineSegments/);
  assert.match(js, /size: 0\.48/);
  assert.match(js, /function triggerGrandFinale/);
  assert.match(js, /document\.body\.dataset\.fireworkBursts = "0"/);
  assert.match(html, /id="finale-button"/);
});

test("unbounded 360-degree drag orbit works across globe, works pivot and all scenes", () => {
  assert.match(css, /\.hero-copy\{[^}]*pointer-events:none/);
  assert.match(js, /worksPivot = new THREE\.Group\(\)/);
  assert.match(js, /worksRot\.ty \+= dx \* 0\.0068/);
  assert.match(js, /globeState\.tRotY \+= dx \* 0\.0068/);
  assert.match(js, /orbit\.tYaw \+= dx \* 0\.0048/);
  assert.match(js, /setPointerCapture/);
  assert.doesNotMatch(js, /clamp\(orbit\.tYaw\+dx\*\.0034,-\.95,\.95\)/);
});

test("3D globe features day/night terminator shader, wind stream layer, clouds and 7 beacons", () => {
  assert.match(globeJs, /computeSubsolarDir/);
  assert.match(globeJs, /uDayMap/);
  assert.match(globeJs, /uNightMap/);
  assert.match(globeJs, /function buildWindStreams/);
  assert.match(globeJs, /function setGlobeLayer/);
  assert.match(globeJs, /function flyGlobeToWork/);
  assert.equal((globeJs.match(/workId:/g) || []).length, 7);
  for (const w of WORKS) assert.ok(globeJs.includes(`workId: "${w.id}"`));
  assert.match(html, /data-globe-layer="daynight"/);
  assert.match(html, /data-globe-layer="orbits"/);
  assert.match(html, /data-globe-layer="wind"/);
  assert.match(html, /id="globe-labels"/);
});

test("3A seasonal dioramas and modular builders are wired cleanly", () => {
  assert.match(dioramasJs, /buildAurora/);
  assert.match(dioramasJs, /buildPalaceLanterns/);
  assert.match(dioramasJs, /buildSkyLanterns/);
  assert.match(dioramasJs, /buildLotusLanterns/);
  assert.match(dioramasJs, /buildSearchlights/);
  assert.match(builders, /buildMapleWorld/);
  assert.match(builders, /buildChristmas/);
  assert.match(builders, /buildBoat/);
  assert.match(builders, /buildGears/);
  assert.match(builders, /buildFlag/);
});

test("works catalogue includes 7 open-source flagships and 7 online apps", () => {
  assert.equal(WORKS.length, 7);
  assert.equal(ONLINE_WORKS.length, 7);
  assert.equal(ALL_WORKS.length, 14);
  for (const w of ALL_WORKS) {
    assert.ok(w.id && w.name && w.taglineZh && w.summaryEn);
    assert.match(w.siteUrl, /^https:\/\//);
    assert.ok(readme.includes(w.siteUrl), "README missing " + w.siteUrl);
  }
});

test("audio engine fixes 1D pad chords, crossfades noise loops and adds broadcast mastering", () => {
  assert.match(audioJs, /function crossfadeLoop/);
  assert.match(audioJs, /softAirEq/);
  assert.match(audioJs, /broadcastJingle/);
  assert.match(audioJs, /pad: \[110, 164\.81, 220, 329\.63\]/);
  assert.doesNotMatch(audioJs, /pad: \[\[/);
  assert.doesNotMatch(audioJs, /highpass", freq: 4600/);
  assert.doesNotMatch(audioJs, /cricket/);
  for (const k of ["maple", "newyear", "christmas", "spring", "lantern", "mayday", "dragonboat", "midautumn", "national", "works", "globe"]) {
    assert.ok(audioJs.includes(`${k}: {`), "ambience missing for " + k);
  }
});

test("voice guide includes voice selector, rate selector, prev/next, cues and deep links", () => {
  assert.match(voiceJs, /listVoices/);
  assert.match(voiceJs, /setRate/);
  assert.match(voiceJs, /function prev/);
  assert.match(voiceJs, /function next/);
  assert.match(briefingJs, /PROJECT_CUES/);
  assert.match(briefingJs, /2026 年度总结/);
  assert.match(briefingJs, /2027 年展望/);
  assert.match(briefingJs, /做过的项目/);
  assert.match(html, /id="voice-select"/);
  assert.match(html, /data-voice-rate="1\.15"/);
  assert.match(html, /id="voice-prev"/);
  assert.match(html, /id="voice-next"/);
  assert.match(js, /applyUrlDeepLinks/);
  assert.match(js, /onVoiceCue/);
});

test("README v6 replaces every fragile external stat/snake image with self-hosted SVGs", () => {
  assert.doesNotMatch(readme, /github-readme-stats\.vercel\.app/);
  assert.doesNotMatch(readme, /github-readme-activity-graph\.vercel\.app/);
  assert.doesNotMatch(readme, /raw\.githubusercontent\.com\/hongmaple0820\/hongmaple0820\/output/);
  for (const f of [
    "holiday-scene.svg", "stage-globe.svg", "stage-voice.svg", "star-map.svg",
    "contribution-city.svg", "stats-profile.svg", "stats-languages.svg",
    "activity-graph.svg", "contribution-snake.svg", "hongmaple-footer.svg"
  ]) {
    assert.ok(readme.includes(`./assets/${f}`), `README missing ./assets/${f}`);
    assert.ok(existsSync(new URL(`../assets/${f}`, import.meta.url)), `assets/${f} missing`);
  }
  assert.ok(readme.includes("?theme=globe&voice=all&lang=zh"));
  assert.ok(readme.includes("?theme=newyear&finale=1&lang=zh"));
  assert.ok(readme.includes("鸿枫 (hongmaple)"));
  assert.match(css, /\[hidden\]\{display:none!important\}/);
});
