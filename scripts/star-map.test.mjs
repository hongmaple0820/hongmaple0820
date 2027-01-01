import test from "node:test";
import assert from "node:assert/strict";
import { renderStarMap, WORKS_URL } from "./star-map.mjs";
import { WORKS } from "../experience/works-data.mjs";

test("works constellation is a self-contained animated SVG with all seven projects", () => {
  const svg = renderStarMap();
  assert.match(svg, /^<svg /);
  assert.match(svg, /viewBox="0 0 1200 420"/);
  assert.match(svg, /<title id="title">/);
  assert.match(svg, /<desc id="desc">/);
  assert.doesNotMatch(svg, /<script\b/);
  assert.doesNotMatch(svg, /fonts\.googleapis|vercel\.app/);
  for (const w of WORKS) { assert.ok(svg.includes(w.name), "star map has " + w.name); assert.ok(svg.includes(w.taglineZh), "star map has tagline for " + w.name); }
  assert.match(svg, /@keyframes tw/);
  assert.match(svg, /@keyframes dash/);
  assert.match(svg, /@keyframes shoot/);
  assert.match(svg, /prefers-reduced-motion/);
  assert.match(svg, /点击进入可拖拽的 3D 星图/);
  assert.equal(WORKS_URL, "https://hongmaple0820.github.io/hongmaple0820/?theme=works&lang=zh");
});
