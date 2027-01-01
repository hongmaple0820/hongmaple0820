import test from "node:test";
import assert from "node:assert/strict";
import { splitSpeechChunks, pickVoiceFrom, buildQueue, createVoiceGuide } from "../experience/voice.mjs";
import { BRIEFING_CHAPTERS, ALL_CHAPTER_ID } from "../experience/briefing-data.mjs";

test("narration splits into short chunks and never loses text", () => {
  const text = BRIEFING_CHAPTERS[0].text;
  const chunks = splitSpeechChunks(text, 40);
  assert.ok(chunks.length > 10);
  for (const c of chunks) assert.ok(c.length <= 40, "chunk too long: " + c.length);
  const join = (s) => s.replace(/[\s,，。！？；、：:!?;]/g, "");
  assert.ok(join(chunks.join("")).includes(join(text).slice(0, 80)));
  assert.ok(join(chunks.join("")).length >= join(text).length - 2);
  assert.equal(splitSpeechChunks("", 40).length, 0);
});

test("voice picker prefers natural zh-CN voices and avoids tw/hk", () => {
  const voices = [
    { name: "Microsoft Tracy - Chinese (Traditional, Hong Kong)", lang: "zh-HK", localService: true },
    { name: "Microsoft Huihui - Chinese (Simplified)", lang: "zh-CN", localService: true },
    { name: "Microsoft Xiaoxiao Online (Natural)", lang: "zh-CN", localService: false },
    { name: "Google US English", lang: "en-US", localService: false }
  ];
  assert.equal(pickVoiceFrom(voices, "zh-CN").name, "Microsoft Xiaoxiao Online (Natural)");
  assert.equal(pickVoiceFrom(voices, "zh-CN", true).name, "Microsoft Huihui - Chinese (Simplified)");
  assert.equal(pickVoiceFrom(voices, "en-US").name, "Google US English");
  assert.equal(pickVoiceFrom([], "zh-CN"), null);
});

test("briefing has three chapters covering 2026 review, 2027 outlook and projects", () => {
  assert.equal(BRIEFING_CHAPTERS.length, 3);
  assert.deepEqual(BRIEFING_CHAPTERS.map(c => c.id), ["summary2026", "outlook2027", "projects"]);
  for (const c of BRIEFING_CHAPTERS) {
    assert.ok(c.label && c.labelEn && c.sub && c.subEn);
    assert.ok(c.text.length > 200, c.id + " zh script");
    assert.ok(c.textEn.length > 150, c.id + " en script");
  }
  assert.match(BRIEFING_CHAPTERS[0].text, /2026/);
  assert.match(BRIEFING_CHAPTERS[1].text, /2027/);
  for (const name of ["SCALE Engine", "Memloom", "MapleOS", "Maple Skills", "MapleSky", "拼假计算器"]) {
    assert.ok(BRIEFING_CHAPTERS[2].text.includes(name), "projects chapter mentions " + name);
  }
  const all = buildQueue(BRIEFING_CHAPTERS, ALL_CHAPTER_ID, "zh");
  const one = buildQueue(BRIEFING_CHAPTERS, "projects", "zh");
  assert.ok(all.length > one.length);
  assert.ok(one.every(q => q.chapterId === "projects"));
  assert.equal(all.length, all.filter(q => q.text.length <= 40).length);
});

test("voice guide state machine plays, pauses, resumes and stops with a mocked speech engine", async () => {
  const spoken = [];
  const fakeSynth = {
    speaking: false, pending: false,
    getVoices() { return [{ name: "Mock Xiaoxiao Online", lang: "zh-CN", localService: false }]; },
    addEventListener() {}, cancel() { this.speaking = false; },
    speak(u) {
      spoken.push(u.text);
      this.speaking = true;
      setTimeout(() => { u.onstart?.(); setTimeout(() => { this.speaking = false; u.onend?.(); }, 8); }, 4);
    }
  };
  class FakeUtterance { constructor(text) { this.text = text; } }
  globalThis.window = { speechSynthesis: fakeSynth };
  globalThis.SpeechSynthesisUtterance = FakeUtterance;
  const events = [];
  const guide = createVoiceGuide({ getLang: () => "zh", onState: s => events.push(s) });
  assert.equal(guide.supported, true);
  const ok = guide.play("summary2026");
  assert.equal(ok, true);
  let s = guide.getState();
  assert.equal(s.status, "playing");
  assert.equal(s.chapterId, "summary2026");
  assert.ok(s.total > 3);
  await new Promise(r => setTimeout(r, 30));
  assert.ok(spoken.length >= 1);
  assert.ok(guide.pause());
  s = guide.getState();
  assert.equal(s.status, "paused");
  assert.equal(s.paused, true);
  const atPause = s.index;
  assert.ok(guide.resume());
  await new Promise(r => setTimeout(r, 25));
  s = guide.getState();
  assert.ok(s.index >= atPause, "resumes from the paused chunk");
  assert.equal(s.status, "playing");
  assert.ok(guide.stop());
  s = guide.getState();
  assert.equal(s.status, "idle");
  assert.equal(s.subtitle, "");
  delete globalThis.window;
  delete globalThis.SpeechSynthesisUtterance;
});
