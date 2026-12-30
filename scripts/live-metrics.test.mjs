import test from "node:test";
import assert from "node:assert/strict";
import {extractGameCountFromHtml,applyLiveGameCount} from "./live-metrics.mjs";
test("extracts the game count only from the canonical page title",()=>assert.equal(extractGameCountFromHtml("<html><head><title>AI GAME VAULT · 478 款 AI 游戏盒子</title></head></html>"),478));
test("rejects missing or malformed live counts",()=>{assert.throws(()=>extractGameCountFromHtml("<title>AI GAME VAULT</title>"));assert.throws(()=>extractGameCountFromHtml("<title>AI GAME VAULT · 0 款 AI 游戏</title>"));});
test("replaces stale game metrics without changing unrelated stats",()=>{const payload={works:[{id:"ai-game-vault",stats:[{value:"276",label:"AI 游戏"},{value:"0",label:"安装"}]},{id:"other",stats:[]}]};const next=applyLiveGameCount(payload,478);assert.deepEqual(next.works[0].stats,[{value:"478",label:"款游戏"},{value:"0",label:"安装"}]);assert.deepEqual(next.works[1],payload.works[1]);});
test("fails closed if the canonical work entry is absent",()=>assert.throws(()=>applyLiveGameCount({works:[]},478)));
