import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { renderGlobeCard, renderVoiceCard, GLOBE_URL, VOICE_URL } from "./stage-cards.mjs";

test("stage cards are self-contained animated SVGs with no scripts or external assets", () => {
  for (const svg of [renderGlobeCard(), renderVoiceCard()]) {
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" width="620" height="300"/);
    assert.ok(!/<script/i.test(svg), "SVG must not contain script");
    assert.ok(!/https?:\/\/(?!www\.w3\.org)/.test(svg), "SVG must not reference external assets");
    assert.ok(!/fonts\.googleapis/.test(svg));
    assert.match(svg, /<animate/);
    assert.match(svg, /<title id="t">/);
    assert.match(svg, /<desc id="d">/);
  }
});

test("globe card advertises the interactive globe, seven cities and drag/zoom", () => {
  const svg = renderGlobeCard();
  assert.match(svg, /3D 地球仪/);
  assert.match(svg, /七座城市/);
  assert.match(svg, /四图层/);
  assert.match(svg, /360° 自由手转/);
  assert.match(svg, /12×\+ 城市缩放/);
  assert.match(svg, /右键低空俯瞰/);
  assert.match(svg, /坐标探测/);
  assert.equal((svg.match(/<circle cx="\d+" cy="\d+" r="3" fill="#/g) || []).length, 7, "seven city beacons");
  assert.match(GLOBE_URL, /theme=globe&lang=zh$/);
});

test("voice card covers the three briefing chapters", () => {
  const svg = renderVoiceCard();
  assert.match(svg, /听鸿枫讲一讲/);
  assert.match(svg, /2026 年度总结/);
  assert.match(svg, /2027 年展望/);
  assert.match(svg, /做过的项目/);
  assert.match(svg, /语音导览/);
  assert.match(VOICE_URL, /hongmaple0820\.github\.io\/hongmaple0820\/\?theme=globe&voice=all&lang=zh$/);
});

test("committed stage card assets match the generators", async () => {
  const norm = s => s.replaceAll("\r\n", "\n");
  const globe = await readFile(new URL("../assets/stage-globe.svg", import.meta.url), "utf8");
  const voice = await readFile(new URL("../assets/stage-voice.svg", import.meta.url), "utf8");
  assert.equal(norm(globe), norm(renderGlobeCard()));
  assert.equal(norm(voice), norm(renderVoiceCard()));
});
