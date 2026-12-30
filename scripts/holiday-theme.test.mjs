import test from "node:test";
import assert from "node:assert/strict";
import { lunarParts, selectFestival, renderScene } from "./holiday-theme.mjs";
const d=s=>new Date(s+"T04:00:00+08:00");
test("New Year countdown and animated fireworks",()=>{const t=selectFestival(d("2026-12-30"));assert.equal(t.id,"newyear");const s=renderScene(t,d("2026-12-30"));assert.match(s,/DAYS TO THE NEW YEAR/);assert.match(s,/@keyframes burst/);assert.match(s,/>2<tspan/);});
test("Gregorian festival windows",()=>{assert.equal(selectFestival(d("2026-12-24")).id,"christmas");assert.equal(selectFestival(d("2027-05-02")).id,"mayday");assert.equal(selectFestival(d("2027-10-03")).id,"national");});
test("Chinese lunar festivals use the Chinese calendar",()=>{assert.deepEqual(lunarParts(d("2027-02-06")),{month:1,day:1,leap:false});assert.deepEqual(lunarParts(d("2028-01-26")),{month:1,day:1,leap:false});assert.deepEqual(lunarParts(d("2030-02-03")),{month:1,day:1,leap:false});const spring=selectFestival(d("2027-02-06"));assert.equal(spring.id,"spring");assert.ok(spring.countdown);assert.ok((Date.UTC(spring.countdown.year,spring.countdown.month-1,spring.countdown.day)-Date.UTC(2027,1,6))/86400000>300);assert.equal(selectFestival(d("2027-02-20")).id,"lantern");assert.equal(selectFestival(d("2027-06-09")).id,"dragonboat");assert.equal(selectFestival(d("2027-09-15")).id,"midautumn");});
test("Maple identity remains outside festival windows",()=>assert.equal(selectFestival(d("2027-03-18")).id,"maple"));
test("SVG is self-contained and accessible",()=>{const s=renderScene(selectFestival(d("2026-12-30")),d("2026-12-30"));assert.match(s,/^<svg /);assert.match(s,/<title id="title">/);assert.match(s,/<desc id="desc">/);assert.match(s,/viewBox="0 0 1200 360"/);assert.doesNotMatch(s,/<script\b/);});
