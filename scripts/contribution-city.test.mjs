import test from "node:test";
import assert from "node:assert/strict";
import { renderCity, levelIndex } from "./contribution-city.mjs";

const sample=Array.from({length:364},(_,i)=>({date:`2026-01-${String((i%28)+1).padStart(2,"0")}`,count:i%9===0?12:i%4===0?3:0,level:i%9===0?4:i%4===0?2:0}));

test("contribution level buckets map to the five city palettes",()=>{
 assert.equal(levelIndex("NONE"),0);assert.equal(levelIndex("FIRST_QUARTILE"),1);assert.equal(levelIndex("FOURTH_QUARTILE"),4);assert.equal(levelIndex("unknown"),0);
});

test("the contribution city is an isometric, animated, self-contained SVG",()=>{
 const svg=renderCity(sample);
 assert.match(svg,/^<svg /);assert.match(svg,/width="1200" height="460" viewBox="0 0 1200 460"/);
 assert.match(svg,/<title id="title">/);assert.match(svg,/<desc id="desc">/);
 assert.doesNotMatch(svg,/<script\b/);
 assert.match(svg,/@keyframes tw/);assert.match(svg,/class="twinkle"/);
 // 7-day weeks at index%9 and index%4 populate towers; empty days stay flat tiles with no height.
 const towers=(svg.match(/fill="#6E362B"|fill="#A8432F"|fill="#DA6A45"|fill="#F0A35E"|fill="#FFD79A"/g)||[]).length;
 assert.ok(towers>80,"expected many tower faces, got "+towers);
 const total=sample.reduce((s,d)=>s+d.count,0);
 assert.ok(svg.includes(`>${total}<`),"total contributions shown in stats card");
 assert.ok(svg.includes("次贡献"));assert.ok(svg.includes("ACTIVE DAYS"));
 assert.ok(svg.includes("?theme=works&amp;lang=zh"));
 assert.ok(svg.includes("长成一座城"));
});

test("renderCity handles an empty history without throwing",()=>{
 const svg=renderCity([]);
 assert.match(svg,/^<svg /);assert.ok(svg.includes(">0<"));assert.match(svg,/<desc id="desc">/);
});
