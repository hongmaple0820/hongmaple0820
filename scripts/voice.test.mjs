import test from "node:test";
import assert from "node:assert/strict";
import { splitSpeechChunks, pickVoiceFrom, buildQueue, createVoiceGuide } from "../experience/voice.mjs";
import { BRIEFING_CHAPTERS, ALL_CHAPTER_ID, matchProjectCue } from "../experience/briefing-data.mjs";

test("narration splits into short chunks and never loses text", () => {
  const text = BRIEFING_CHAPTERS[0].text;
  const chunks = splitSpeechChunks(text, 40);
  assert.ok(chunks.length > 10);
  for (const c of chunks) assert.ok(c.length <= 40, "chunk too long: " + c.length);
  const join = s => s.replace(/[\s,，。！？；、：:!?;]/g, "");
  assert.ok(join(chunks.join("")).includes(join(text).slice(0, 80)));
  assert.ok(join(chunks.join("")).length >= join(text).length - 2);
  assert.equal(splitSpeechChunks("", 40).length, 0);
});

test("voice picker prefers natural zh-CN voices, supports explicit choice and avoids tw/hk", () => {
  const voices = [
    { name: "Microsoft Tracy - Chinese (Traditional, Hong Kong)", lang: "zh-HK", localService: true },
    { name: "Microsoft Huihui - Chinese (Simplified)", lang: "zh-CN", localService: true },
    { name: "Microsoft Xiaoxiao Online (Natural)", lang: "zh-CN", localService: false },
    { name: "Microsoft Yunxi Online (Natural)", lang: "zh-CN", localService: false },
    { name: "Google US English", lang: "en-US", localService: false }
  ];
  assert.equal(pickVoiceFrom(voices, "zh-CN").name, "Microsoft Xiaoxiao Online (Natural)");
  assert.equal(pickVoiceFrom(voices, "zh-CN", false, "Microsoft Yunxi Online (Natural)").name, "Microsoft Yunxi Online (Natural)");
  assert.equal(pickVoiceFrom(voices, "zh-CN", true).name, "Microsoft Huihui - Chinese (Simplified)");
  assert.equal(pickVoiceFrom(voices, "en-US").name, "Google US English");
  assert.equal(pickVoiceFrom([], "zh-CN"), null);
});

test("briefing covers 2026 review, 2027 outlook, all major projects and cue matching", () => {
  assert.equal(BRIEFING_CHAPTERS.length, 3);
  assert.deepEqual(BRIEFING_CHAPTERS.map(c => c.id), ["summary2026", "outlook2027", "projects"]);
  for (const c of BRIEFING_CHAPTERS) {
    assert.ok(c.label && c.labelEn && c.sub && c.subEn);
    assert.ok(c.text.length > 260, c.id + " zh script");
    assert.ok(c.textEn.length > 200, c.id + " en script");
  }
  assert.match(BRIEFING_CHAPTERS[0].text, /2026/);
  assert.match(BRIEFING_CHAPTERS[1].text, /2027/);
  for (const name of ["SCALE Engine", "Memloom", "MapleOS", "Maple Skills", "MapleSky", "拼假计算器", "AI 资讯", "Beacon of Ash"]) {
    assert.ok(BRIEFING_CHAPTERS[2].text.includes(name), "projects chapter mentions " + name);
  }
  assert.equal(matchProjectCue("接下来介绍 SCALE Engine 是治理引擎")?.workId, "scale-engine");
  assert.equal(matchProjectCue("MapleSky 枫境是气象引擎")?.workId, "maplesky");
  const all = buildQueue(BRIEFING_CHAPTERS, ALL_CHAPTER_ID, "zh");
  const one = buildQueue(BRIEFING_CHAPTERS, "projects", "zh");
  assert.ok(all.length > one.length);
  assert.ok(one.every(q => q.chapterId === "projects"));
  assert.equal(all.length, all.filter(q => q.text.length <= 40).length);
});

test("voice guide supports play, pause, resume, prev/next, rate, voice list, cue and stop", async () => {
  const spoken = [];
  const cues = [];
  const fakeSynth = {
    speaking: false, pending: false,
    getVoices() {
      return [
        { name: "Mock Xiaoxiao Online", lang: "zh-CN", localService: false },
        { name: "Mock Huihui", lang: "zh-CN", localService: true }
      ];
    },
    addEventListener() {}, cancel() { this.speaking = false; },
    speak(u) {
      spoken.push({ text: u.text, rate: u.rate });
      this.speaking = true;
      setTimeout(() => { u.onstart?.(); setTimeout(() => { this.speaking = false; u.onend?.(); }, 18); }, 5);
    }
  };
  class FakeUtterance { constructor(text) { this.text = text; } }
  globalThis.window = { speechSynthesis: fakeSynth };
  globalThis.SpeechSynthesisUtterance = FakeUtterance;
  const guide = createVoiceGuide({ getLang: () => "zh", onCue: c => cues.push(c) });
  assert.equal(guide.supported, true);
  assert.equal(guide.listVoices("zh-CN").length, 2);
  assert.equal(guide.setRate(1.15), 1.15);
  assert.equal(guide.setVoiceName("Mock Huihui"), "Mock Huihui");

  assert.equal(guide.play("projects"), true);
  await new Promise(r => setTimeout(r, 35));
  assert.ok(spoken.length >= 1);
  assert.equal(spoken[0].rate, 1.15);

  const beforeNext = guide.getState().index;
  assert.equal(guide.next(), true);
  await new Promise(r => setTimeout(r, 90));
  assert.ok(guide.getState().index >= beforeNext);

  assert.equal(guide.prev(), true);
  await new Promise(r => setTimeout(r, 90));

  assert.ok(guide.pause());
  assert.equal(guide.getState().status, "paused");
  assert.ok(guide.resume());
  await new Promise(r => setTimeout(r, 30));
  assert.equal(guide.getState().status, "playing");

  assert.ok(guide.stop());
  const stopped = guide.getState();
  assert.equal(stopped.status, "idle");
  assert.equal(stopped.subtitle, "");
  delete globalThis.window;
  delete globalThis.SpeechSynthesisUtterance;
});
