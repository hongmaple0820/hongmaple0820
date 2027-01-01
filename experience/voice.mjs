// Voice guide engine — adapted from MapleSky's WeatherVoiceAnnouncer approach:
//   · split long narration into <= 40-char chunks (Chromium silently stops long utterances)
//   · prefer natural Chinese voices, fall back from remote → local → browser default
//   · 2.4s start watchdog + per-chunk stall watchdog so a silent engine can never hang the UI
//   · sentence-level pause / resume (resumes from the current chunk), strict token cancellation
//   · state machine: idle → playing ⇄ paused → idle | error
// Runs entirely in the browser with the Web Speech API (no backend, no audio files).

import { BRIEFING_CHAPTERS, ALL_CHAPTER_ID, chapterById, labelOf, scriptOf } from "./briefing-data.mjs";

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/** Split narration into speakable chunks no longer than MAX_CHUNK characters. */
export function splitSpeechChunks(text, MAX_CHUNK = 40) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (!(MAX_CHUNK > 0)) MAX_CHUNK = 40;
  const sentences = clean.split(/(?<=[。！？；!?;\n])/).map(s => s.trim()).filter(Boolean);
  const chunks = [];
  let buf = "";
  const flush = () => { if (buf.trim()) { chunks.push(buf.trim()); buf = ""; } };
  for (const s of sentences) {
    if (s.length > MAX_CHUNK) {
      flush();
      const parts = s.split(/(?<=[，,、：:])/).map(x => x.trim()).filter(Boolean);
      for (const sp of parts) {
        if (sp.length > MAX_CHUNK) {
          flush();
          for (let i = 0; i < sp.length; i += MAX_CHUNK) chunks.push(sp.slice(i, i + MAX_CHUNK));
        } else {
          if ((buf + sp).length > MAX_CHUNK && buf) flush();
          buf += sp;
        }
      }
      flush();
    } else if ((buf + s).length > MAX_CHUNK && buf) {
      flush();
      buf = s;
    } else {
      buf += s;
    }
  }
  flush();
  return chunks.length ? chunks : [clean];
}

/** Pick the most natural voice for a language from a list of SpeechSynthesisVoice-like objects. */
export function pickVoiceFrom(voices, targetLang = "zh-CN", preferLocalOnly = false) {
  if (!Array.isArray(voices) || !voices.length) return null;
  const lower = String(targetLang || "zh-CN").toLowerCase();
  const prefix = lower.slice(0, 2);
  if (prefix === "zh") {
    const zh = voices.filter(v => /zh|cmn/i.test(v.lang || ""));
    if (!zh.length) return null;
    const wantsTwHk = lower.includes("tw") || lower.includes("hk");
    const region = wantsTwHk
      ? zh.filter(v => /tw|hk|hant/i.test(v.lang || ""))
      : zh.filter(v => /cn|sg|hans|^zh$/i.test(v.lang || "") || !/tw|hk|yue/i.test(v.lang || ""));
    const pool = region.length ? region : zh;
    if (preferLocalOnly) return pool.find(v => v.localService) || null;
    return pool.find(v => /Xiaoxiao|Yunxi|Xiaoyi|Tingting|Mei-Jia|Yunjian|Google 普通话|Microsoft.*Online/i.test(v.name || "")) ||
      pool.find(v => v.localService) || pool[0];
  }
  const matched = voices.filter(v => String(v.lang || "").toLowerCase().startsWith(prefix));
  if (preferLocalOnly) return matched.find(v => v.localService) || null;
  return matched.find(v => /Natural|Online|Google|Samantha|Aria|Jenny|Guy|Zira/i.test(v.name || "")) ||
    matched.find(v => v.localService) || matched[0] || null;
}

/** Flatten chapters into a queue of small chunks for one chapter or all of them. */
export function buildQueue(chapters, scope = ALL_CHAPTER_ID, lang = "zh", maxChunk = 40) {
  const langKey = lang === "en" ? "en" : "zh";
  const list = scope === ALL_CHAPTER_ID ? chapters : chapters.filter(c => c.id === scope);
  const queue = [];
  for (const c of list) {
    const chunks = splitSpeechChunks(scriptOf(c, langKey), maxChunk);
    chunks.forEach((text, i) => queue.push({
      chapterId: c.id,
      chapterNo: c.no,
      chapterLabel: labelOf(c, langKey),
      text,
      indexInChapter: i,
      chunksInChapter: chunks.length
    }));
  }
  return queue;
}

export function ttsSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
}

export function createVoiceGuide({ getLang = () => "zh", onState = () => {}, onError = () => {} } = {}) {
  let speaking = false, paused = false, status = "idle", error = "";
  let queue = [], cursor = -1, lastScope = ALL_CHAPTER_ID;
  let token = 0, activeUtterance = null;
  let chunkTimer = null, startGuardTimer = null, watchdogTimer = null, stallTimer = null;
  let preferLocal = false, voicesReady = false, activeVoiceName = "", activeLang = "zh-CN";
  const synth = ttsSupported() ? window.speechSynthesis : null;
  if (synth) {
    try {
      synth.getVoices();
      synth.addEventListener?.("voiceschanged", () => { voicesReady = true; });
    } catch (_) {}
  }

  function current() { return cursor >= 0 && cursor < queue.length ? queue[cursor] : null; }
  function snapshot() {
    const cur = current();
    const total = queue.length || 0;
    const progress = total && cursor >= 0 ? Math.round(((cursor + (status === "idle" ? 1 : 0)) / total) * 100) : 0;
    return {
      supported: !!synth, speaking, paused, status, error,
      scope: lastScope, chapterId: cur ? cur.chapterId : "",
      chapterLabel: cur ? cur.chapterLabel : "",
      subtitle: cur ? cur.text : "",
      index: cursor >= 0 && total ? cursor + 1 : 0,
      total, progress: clamp(progress, 0, 100),
      lang: activeLang, voice: activeVoiceName
    };
  }
  function emit() { try { onState(snapshot()); } catch (_) {} }
  function clearTimers() {
    if (chunkTimer) { clearTimeout(chunkTimer); chunkTimer = null; }
    if (startGuardTimer) { clearTimeout(startGuardTimer); startGuardTimer = null; }
    if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
    if (stallTimer) { clearTimeout(stallTimer); stallTimer = null; }
  }
  function cancelSynth() { try { synth && synth.cancel(); } catch (_) {} }
  function fail(message) {
    clearTimers();
    cancelSynth();
    activeUtterance = null;
    speaking = false; paused = false; status = "error"; error = message;
    emit();
    try { onError(message); } catch (_) {}
  }
  function finish() {
    clearTimers();
    activeUtterance = null;
    speaking = false; paused = false; status = "idle"; error = "";
    cursor = -1; queue = [];
    emit();
  }
  function targetLang() { return getLang() === "en" ? "en-US" : "zh-CN"; }

  function speakAt(idx, retryMode, tok) {
    if (tok !== token || !speaking || paused) return;
    if (idx >= queue.length) { finish(); return; }
    cursor = idx;
    const item = queue[idx];
    const lang = activeLang;
    const u = new SpeechSynthesisUtterance(item.text);
    activeUtterance = u;
    u.lang = lang;
    u.rate = lang.startsWith("zh") ? 1.0 : 1.02;
    u.pitch = 1.0;
    u.volume = 1.0;
    const useLocal = retryMode === 1 || preferLocal;
    const v = retryMode >= 2 ? null : pickVoiceFrom(synth.getVoices() || [], lang, useLocal);
    if (v) u.voice = v;
    activeVoiceName = v ? String(v.name || "") : "browser-default";
    emit();

    let started = false, settled = false;
    const advance = () => {
      if (settled || tok !== token || paused) return;
      settled = true;
      clearTimers();
      activeUtterance = null;
      chunkTimer = setTimeout(() => speakAt(idx + 1, 0, tok), 45);
    };
    const retryOrFail = (reason) => {
      if (settled || tok !== token) return;
      settled = true;
      clearTimers();
      cancelSynth();
      if (retryMode === 0 && v && !v.localService) {
        preferLocal = true;
        chunkTimer = setTimeout(() => speakAt(idx, 1, tok), 70);
        return;
      }
      if (retryMode < 2 && v) {
        chunkTimer = setTimeout(() => speakAt(idx, 2, tok), 70);
        return;
      }
      fail(reason);
    };

    u.onstart = () => {
      if (tok !== token) return;
      started = true;
      if (startGuardTimer) { clearTimeout(startGuardTimer); startGuardTimer = null; }
      if (status !== "playing") { status = "playing"; emit(); }
    };
    u.onend = advance;
    u.onerror = ev => {
      if (settled || tok !== token || paused) return;
      const code = String(ev?.error || "");
      if (code === "canceled" || code === "interrupted") { settled = true; return; }
      retryOrFail("voice_error:" + (code || "unknown"));
    };

    // Fast start watchdog: catches silent Chromium speechSynthesis stalls.
    startGuardTimer = setTimeout(() => {
      if (started || settled || tok !== token || paused) return;
      if (synth.speaking) { started = true; return; }
      retryOrFail("start_timeout");
    }, 2400);
    // Per-chunk stall guard; never lets one stuck chunk freeze the whole narration.
    const guardMs = clamp(item.text.length * 330 + 4000, 6500, 16000);
    watchdogTimer = setTimeout(() => {
      if (settled || tok !== token || paused) return;
      if (!synth.speaking && !synth.pending) { advance(); return; }
      try { synth.resume(); } catch (_) {}
      stallTimer = setTimeout(() => { if (!settled && tok === token && !paused) advance(); }, 4000);
    }, guardMs);

    try {
      if (synth.paused) synth.resume();
      synth.speak(u);
    } catch (_) {
      fail("speak_exception");
    }
  }

  function launch(idx, tok) {
    const start = () => {
      if (tok !== token || !speaking || paused) return;
      speakAt(idx, 0, tok);
    };
    const voices = synth.getVoices() || [];
    if (!voices.length && !voicesReady) {
      let fired = false;
      const go = () => { if (fired || tok !== token || paused) return; fired = true; speakAt(idx, 0, tok); };
      try { synth.addEventListener?.("voiceschanged", go, { once: true }); } catch (_) {}
      chunkTimer = setTimeout(go, 300);
    } else start();
  }

  function play(scope = ALL_CHAPTER_ID) {
    if (!synth) { error = "unsupported"; status = "error"; emit(); try { onError("unsupported"); } catch (_) {} return false; }
    const lang = getLang() === "en" ? "en" : "zh";
    const nextQueue = buildQueue(BRIEFING_CHAPTERS, scope, lang);
    if (!nextQueue.length) return false;
    const tok = ++token;
    clearTimers();
    const needCancel = synth.speaking || synth.pending;
    if (needCancel) cancelSynth();
    queue = nextQueue; cursor = 0; lastScope = scope;
    activeLang = targetLang(); preferLocal = false; error = "";
    speaking = true; paused = false; status = "playing";
    activeVoiceName = "";
    emit();
    if (needCancel) chunkTimer = setTimeout(() => launch(0, tok), 80);
    else launch(0, tok);
    return true;
  }
  function pause() {
    if (!synth || !speaking || paused) return false;
    paused = true; status = "paused"; token++;
    clearTimers();
    cancelSynth();
    activeUtterance = null;
    emit();
    return true;
  }
  function resume() {
    if (!synth || !speaking || !paused) return false;
    paused = false; status = "playing"; error = "";
    const tok = ++token;
    emit();
    launch(Math.max(0, cursor), tok);
    return true;
  }
  function stop() {
    token++;
    clearTimers();
    if (synth) cancelSynth();
    activeUtterance = null;
    const was = speaking;
    speaking = false; paused = false; status = "idle"; error = "";
    queue = []; cursor = -1;
    if (was || true) emit();
    return was;
  }
  function toggle(scope = lastScope) {
    if (speaking) return paused ? resume() : pause();
    return play(scope);
  }
  function setScope(scope) { lastScope = scope; return play(scope); }
  function progressPercent() { return snapshot().progress; }

  return { supported: !!synth, play, toggle, pause, resume, stop, setScope, getState: snapshot, progressPercent };
}
