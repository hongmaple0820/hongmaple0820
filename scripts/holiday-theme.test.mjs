import test from "node:test";
import assert from "node:assert/strict";
import { lunarParts, selectFestival, renderScene } from "./holiday-theme.mjs";
const d=s=>new Date(s+"T04:00:00+08:00");
test("New Year countdown and animated fireworks",()=>{const t=selectFestival(d("2026-12-30"));assert.equal(t.id,"newyear");const s=renderScene(t,d("2026-12-30"));assert.match(s,/DAYS TO THE NEW YEAR/);assert.match(s,/@keyframes burst/);assert.match(s,/>2<tspan/);});
test("Gregorian festival windows",()=>{assert.equal(selectFestival(d("2026-12-24")).id,"christmas");assert.equal(selectFestival(d("2027-05-02")).id,"mayday");assert.equal(selectFestival(d("2027-10-03")).id,"national");});
test("Chinese lunar festivals use the Chinese calendar",()=>{assert.deepEqual(lunarParts(d("2027-02-06")),{month:1,day:1,leap:false});assert.deepEqual(lunarParts(d("2028-01-26")),{month:1,day:1,leap:false});assert.deepEqual(lunarParts(d("2030-02-03")),{month:1,day:1,leap:false});const spring=selectFestival(d("2027-02-06"));assert.equal(spring.id,"spring");assert.ok(spring.countdown);assert.ok((Date.UTC(spring.countdown.year,spring.countdown.month-1,spring.countdown.day)-Date.UTC(2027,1,6))/86400000>300);assert.equal(selectFestival(d("2027-02-20")).id,"lantern");assert.equal(selectFestival(d("2027-06-09")).id,"dragonboat");assert.equal(selectFestival(d("2027-09-15")).id,"midautumn");});
test("Maple identity remains outside festival windows",()=>assert.equal(selectFestival(d("2027-03-18")).id,"maple"));
test("SVG is self-contained and accessible",()=>{const s=renderScene(selectFestival(d("2026-12-30")),d("2026-12-30"));assert.match(s,/^<svg /);assert.match(s,/<title id="title">/);assert.match(s,/<desc id="desc">/);assert.match(s,/viewBox="0 0 1200 360"/);assert.doesNotMatch(s,/<script\b/);});

test("cinematic seasonal banner is bilingual, layered and interactive",async()=>{
 const {renderScene}=await import("./holiday-theme.mjs");
 const t=selectFestival(d("2026-12-30")),s=renderScene(t,d("2026-12-30"));
 assert.match(s,/新年快乐/);assert.match(s,/HAPPY NEW YEAR/);assert.match(s,/距新年还有 · DAYS TO THE NEW YEAR/);
 assert.match(s,/font-family="'Noto Serif SC'/);
 assert.match(s,/class="beam"/);assert.match(s,/@keyframes beamSway/);assert.match(s,/class="bokeh"/);assert.match(s,/@keyframes bokehFloat/);
 assert.match(s,/url\(#reflMask\)/);assert.match(s,/url\(#glass\)/);assert.match(s,/class="sheen"/);assert.match(s,/@keyframes sheen/);
 assert.match(s,/<a class="scene-link" href="https:\/\/hongmaple0820\.github\.io\/hongmaple0820\/"/);
 assert.doesNotMatch(s,/<script\b/);assert.doesNotMatch(s,/fonts\.googleapis/);
});
test("nine seasonal portals are self-contained animated cards",async()=>{
 const {renderPortal,PORTAL_ORDER,THEMES}=await import("./holiday-theme.mjs");
 assert.equal(PORTAL_ORDER.length,9);
 for(const id of PORTAL_ORDER){
  const s=renderPortal(id,d("2027-03-18"));
  assert.match(s,/^<svg /);assert.match(s,/viewBox="0 0 380 220"/);assert.match(s,/<title id="title">/);assert.doesNotMatch(s,/<script\b/);
  assert.ok(s.includes("点击进入"));assert.ok(s.includes("?theme="+id+"&amp;lang=zh"));
  assert.ok(s.includes(THEMES[id].title));assert.match(s,/@keyframes/);
 }
 assert.notEqual(renderPortal("maple",d("2027-03-18")),renderPortal("christmas",d("2027-03-18")));
});
test("profile footer is a bilingual orbital scene",async()=>{
 const {renderFooter}=await import("./holiday-theme.mjs");
 const s=renderFooter(d("2027-03-18"));
 assert.match(s,/viewBox="0 0 1200 300"/);assert.match(s,/<title id="title">/);
 assert.ok(s.includes("把认真做过的事，留在光里。"));assert.ok(s.includes("BUILT WITH CARE · LEFT IN THE LIGHT"));
 for(const label of ["枫季","跨年","圣诞","春节","元宵","五一","端午"])assert.ok(s.includes(label),"footer orbits "+label);
 assert.match(s,/@keyframes dash/);assert.match(s,/进入可交互 3D 世界/);assert.doesNotMatch(s,/<script\b/);
});
