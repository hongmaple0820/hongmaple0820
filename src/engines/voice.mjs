// Voice guide engine — faithfully aligned with MapleSky's RadioAudioPipeline & WeatherVoiceAnnouncer:
//   · Tier 1 (Studio Neural Broadcast): plays self-hosted neural MP3 narration (XiaoxiaoNeural / AriaNeural)
//     routed through MapleSky's WebAudio Broadcast Mastering Chain (180Hz warm low-shelf +2.6dB,
//     3.1kHz presence +2.2dB, soft DynamicsCompressor -18dB/3.2:1) with exact cue-synced subtitles & 3D cues.
//   · Tier 2 (Guarded Web Speech fallback): splits narration into <= 40-char chunks, ranks natural voices,
//     runs 2.4s start watchdog + per-chunk stall guard, supports explicit system voice selection.
//   · Zero external CDN dependencies; works seamlessly in Node unit tests and all modern browsers.

import {
  BRIEFING_CHAPTERS,
  ALL_CHAPTER_ID,
  labelOf,
  scriptOf,
  matchProjectCue
} from "./briefing-data.mjs";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ZH_NATURAL_RE = /Xiaoxiao|Yunxi|Xiaoyi|Yunjian|Yunyang|Tingting|Mei-Jia|Google 普通话|Microsoft.*Online/i;
const EN_NATURAL_RE = /Natural|Online|Google|Samantha|Aria|Jenny|Guy|Zira/i;
const STUDIO_VOICE_PREFIX = "studio-neural:";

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

function rankVoices(voices, targetLang = "zh-CN") {
  if (!Array.isArray(voices) || !voices.length) return [];
  const lower = String(targetLang || "zh-CN").toLowerCase();
  const prefix = lower.slice(0, 2);
  let pool;
  if (prefix === "zh") {
    const zh = voices.filter(v => /zh|cmn/i.test(v.lang || ""));
    const wantsTwHk = lower.includes("tw") || lower.includes("hk");
    const region = wantsTwHk
      ? zh.filter(v => /tw|hk|hant/i.test(v.lang || ""))
      : zh.filter(v => /cn|sg|hans|^zh$/i.test(v.lang || "") || !/tw|hk|yue/i.test(v.lang || ""));
    pool = region.length ? region : zh;
  } else {
    pool = voices.filter(v => String(v.lang || "").toLowerCase().startsWith(prefix));
  }
  const natRe = prefix === "zh" ? ZH_NATURAL_RE : EN_NATURAL_RE;
  return [...pool].sort((a, b) => {
    const sa = (natRe.test(a.name || "") ? 4 : 0) + (a.localService ? 1 : 2);
    const sb = (natRe.test(b.name || "") ? 4 : 0) + (b.localService ? 1 : 2);
    return sb - sa;
  });
}

export function pickVoiceFrom(voices, targetLang = "zh-CN", preferLocalOnly = false, preferredName = "") {
  const ranked = rankVoices(voices, targetLang);
  if (!ranked.length) return null;
  if (preferredName && !preferLocalOnly) {
    const exact = ranked.find(v => v.name === preferredName);
    if (exact) return exact;
  }
  if (preferLocalOnly) return ranked.find(v => v.localService) || null;
  return ranked[0];
}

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
  const hasWebSpeech = typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined";
  const hasAudio = typeof window !== "undefined" && typeof Audio !== "undefined";
  return hasWebSpeech || hasAudio;
}

// MapleSky RadioAudioPipeline: warm broadcast EQ + presence boost + soft compressor for HTMLAudioElement
function createRadioMasteringChain() {
  let ctx = null, warmEq = null, presenceEq = null, comp = null, gain = null;
  const wired = new WeakSet();
  function attach(audioEl) {
    if (!audioEl || typeof window === "undefined") return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || wired.has(audioEl)) return;
    try {
      if (!ctx) {
        ctx = new AC();
        warmEq = ctx.createBiquadFilter(); warmEq.type = "lowshelf"; warmEq.frequency.value = 180; warmEq.gain.value = 2.6;
        presenceEq = ctx.createBiquadFilter(); presenceEq.type = "peaking"; presenceEq.frequency.value = 3100; presenceEq.Q.value = 1.1; presenceEq.gain.value = 2.2;
        comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.knee.value = 18; comp.ratio.value = 3.2; comp.attack.value = 0.006; comp.release.value = 0.18;
        gain = ctx.createGain(); gain.gain.value = 1.05;
        warmEq.connect(presenceEq); presenceEq.connect(comp); comp.connect(gain); gain.connect(ctx.destination);
      }
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const src = ctx.createMediaElementSource(audioEl);
      src.connect(warmEq);
      wired.add(audioEl);
    } catch {}
  }
  function resume() { if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {}); }
  return { attach, resume };
}

export function createVoiceGuide({
  getLang = () => "zh",
  onState = () => {},
  onError = () => {},
  onCue = () => {},
  onVoicesChange = () => {},
  rateStorageKey = "hm-voice-rate",
  voiceStorageKey = "hm-voice-name"
} = {}) {
  let speaking = false, paused = false, status = "idle", error = "";
  let queue = [], cursor = -1, lastScope = ALL_CHAPTER_ID;
  let token = 0, activeUtterance = null;
  let chunkTimer = null, startGuardTimer = null, watchdogTimer = null, stallTimer = null;
  let preferLocal = false, voicesReady = false, activeVoiceName = "", activeLang = "zh-CN";
  let speechRate = 1.0, selectedVoiceName = "";

  // Tier 1 Studio Neural Audio state
  let manifest = null, manifestPromise = null;
  let audioEl = null, activeMode = "none"; // "studio" | "speech" | "none"
  let studioChapters = [], studioChapterIdx = -1, loadedTrackIdx = -1, lastCueKey = "";
  const radioChain = createRadioMasteringChain();

  try {
    const savedRate = Number(localStorage.getItem(rateStorageKey));
    if (Number.isFinite(savedRate) && savedRate >= 0.8 && savedRate <= 1.4) speechRate = savedRate;
    selectedVoiceName = localStorage.getItem(voiceStorageKey) || "";
  } catch {}

  const synth = typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined"
    ? window.speechSynthesis : null;
  const canUseStudioAudio = typeof window !== "undefined" && typeof Audio !== "undefined" && typeof fetch === "function" &&
    typeof location !== "undefined" && /^https?:/.test(location.protocol || "");

  if (synth) {
    try {
      synth.getVoices();
      synth.addEventListener?.("voiceschanged", () => {
        voicesReady = true;
        try { onVoicesChange(listVoices()); } catch {}
      });
    } catch {}
  }

  function loadManifest() {
    if (!canUseStudioAudio) return Promise.resolve(null);
    if (manifest) return Promise.resolve(manifest);
    if (!manifestPromise) {
      manifestPromise = fetch("/audio/manifest.json", { cache: "no-cache" })
        .catch(() => fetch("./audio/manifest.json", { cache: "no-cache" }))
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (data && data.tracks) {
            manifest = data;
            try { onVoicesChange(listVoices()); } catch {}
          }
          return manifest;
        })
        .catch(() => null);
    }
    return manifestPromise;
  }
  if (canUseStudioAudio) loadManifest();

  function targetLang() { return getLang() === "en" ? "en-US" : "zh-CN"; }
  function langKeyOf() { return getLang() === "en" ? "en" : "zh"; }
  function current() { return cursor >= 0 && cursor < queue.length ? queue[cursor] : null; }

  function wantsStudioVoice() {
    if (!canUseStudioAudio) return false;
    if (!selectedVoiceName) return true;
    return selectedVoiceName.startsWith(STUDIO_VOICE_PREFIX);
  }

  function listVoices(langCode = targetLang()) {
    const out = [];
    const key = String(langCode || "zh-CN").toLowerCase().startsWith("en") ? "en" : "zh";
    if (manifest?.voices?.[key]) {
      out.push({
        name: `${STUDIO_VOICE_PREFIX}${key}`,
        label: manifest.voices[key].label,
        lang: key === "en" ? "en-US" : "zh-CN",
        localService: true,
        recommended: true,
        studio: true
      });
    }
    if (synth) {
      const natRe = key === "zh" ? ZH_NATURAL_RE : EN_NATURAL_RE;
      for (const v of rankVoices(synth.getVoices() || [], langCode)) {
        out.push({
          name: v.name,
          label: v.name,
          lang: v.lang,
          localService: !!v.localService,
          recommended: natRe.test(v.name || ""),
          studio: false
        });
      }
    }
    return out;
  }

  function snapshot() {
    const cur = current();
    const total = queue.length || 0;
    const progress = total && cursor >= 0 ? Math.round(((cursor + (status === "idle" ? 1 : 0)) / total) * 100) : 0;
    return {
      supported: !!(synth || canUseStudioAudio), speaking, paused, status, error,
      scope: lastScope,
      engine: activeMode,
      chapterId: cur ? cur.chapterId : "",
      chapterLabel: cur ? cur.chapterLabel : "",
      subtitle: cur ? cur.text : "",
      index: cursor >= 0 && total ? cursor + 1 : 0,
      total, progress: clamp(progress, 0, 100),
      lang: activeLang, voice: activeVoiceName,
      rate: speechRate, selectedVoice: selectedVoiceName
    };
  }
  function emit() { try { onState(snapshot()); } catch {} }
  function clearTimers() {
    if (chunkTimer) { clearTimeout(chunkTimer); chunkTimer = null; }
    if (startGuardTimer) { clearTimeout(startGuardTimer); startGuardTimer = null; }
    if (watchdogTimer) { clearTimeout(watchdogTimer); watchdogTimer = null; }
    if (stallTimer) { clearTimeout(stallTimer); stallTimer = null; }
  }
  function cancelSynth() { try { synth?.cancel(); } catch {} }
  function stopStudioAudio() {
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.onended = null;
        audioEl.onerror = null;
        audioEl.ontimeupdate = null;
        audioEl.removeAttribute("src");
        audioEl.load();
      } catch {}
    }
    studioChapters = [];
    studioChapterIdx = -1;
    loadedTrackIdx = -1;
    lastCueKey = "";
  }
  function fail(message) {
    clearTimers(); cancelSynth(); stopStudioAudio(); activeUtterance = null;
    speaking = false; paused = false; status = "error"; error = message; activeMode = "none";
    emit(); try { onError(message); } catch {}
  }
  function finish() {
    clearTimers(); stopStudioAudio(); activeUtterance = null;
    speaking = false; paused = false; status = "idle"; error = ""; activeMode = "none";
    cursor = -1; queue = [];
    emit();
  }

  function triggerCueFor(item) {
    if (!item) return;
    const key = `${item.chapterId}:${item.text}`;
    if (key === lastCueKey) return;
    lastCueKey = key;
    const cue = matchProjectCue(item.text);
    if (cue) { try { onCue({ ...cue, chapterId: item.chapterId }); } catch {} }
  }

  /* ---------------- Tier 1: Studio Neural MP3 + RadioAudioPipeline ---------------- */
  function buildStudioQueue(m, scope, langKey) {
    const list = scope === ALL_CHAPTER_ID ? BRIEFING_CHAPTERS : BRIEFING_CHAPTERS.filter(c => c.id === scope);
    const tracks = [];
    const flat = [];
    for (const c of list) {
      const tr = m?.tracks?.[langKey]?.[c.id];
      if (!tr || !tr.src || !Array.isArray(tr.cues) || !tr.cues.length) return null;
      const baseIndex = flat.length;
      tr.cues.forEach((cue, i) => {
        flat.push({
          chapterId: c.id,
          chapterNo: c.no,
          chapterLabel: labelOf(c, langKey),
          text: cue.text,
          start: cue.start,
          end: cue.end,
          chapterTrackIdx: tracks.length,
          indexInChapter: i,
          chunksInChapter: tr.cues.length
        });
      });
      tracks.push({ chapter: c, track: tr, baseIndex });
    }
    return { tracks, flat };
  }

  function playStudioTrack(trackIdx, seekSec, tok) {
    if (tok !== token || !speaking || paused) return;
    if (trackIdx >= studioChapters.length) { finish(); return; }
    studioChapterIdx = trackIdx;
    const entry = studioChapters[trackIdx];
    const tr = entry.track;
    if (!audioEl) {
      audioEl = new Audio();
      audioEl.preload = "auto";
      audioEl.crossOrigin = "anonymous";
    }
    radioChain.attach(audioEl);
    radioChain.resume();
    activeMode = "studio";
    activeVoiceName = tr.voiceLabel || tr.voice || "Studio Neural";

    const syncCueFromTime = () => {
      if (tok !== token || !speaking) return;
      const nowT = audioEl.currentTime || 0;
      const cues = tr.cues;
      let localIdx = 0;
      for (let i = 0; i < cues.length; i++) {
        if (nowT >= cues[i].start - 0.08) localIdx = i;
        else break;
      }
      const nextGlobal = entry.baseIndex + localIdx;
      if (nextGlobal !== cursor) {
        cursor = nextGlobal;
        emit();
        triggerCueFor(queue[cursor]);
      }
    };

    audioEl.ontimeupdate = syncCueFromTime;
    audioEl.onended = () => {
      if (tok !== token || paused) return;
      playStudioTrack(trackIdx + 1, 0, tok);
    };
    audioEl.onerror = () => {
      if (tok !== token || paused) return;
      // Seamless fallback to Web Speech API if MP3 fails to load
      stopStudioAudio();
      if (synth) {
        activeMode = "speech";
        queue = buildQueue(BRIEFING_CHAPTERS, lastScope, langKeyOf());
        cursor = clamp(cursor, 0, Math.max(0, queue.length - 1));
        launchSpeech(cursor, tok);
      } else {
        fail("audio_load_failed");
      }
    };

    audioEl.src = String(tr.src || "").replace(/^\.\/audio\//, "/audio/");
    loadedTrackIdx = trackIdx;
    audioEl.playbackRate = clamp(speechRate, 0.75, 1.5);
    const applySeekAndPlay = () => {
      if (tok !== token || paused) return;
      if (seekSec > 0.05 && Number.isFinite(audioEl.duration)) {
        try { audioEl.currentTime = Math.min(seekSec, Math.max(0, audioEl.duration - 0.1)); } catch {}
      }
      syncCueFromTime();
      const p = audioEl.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          if (tok !== token || paused) return;
          stopStudioAudio();
          if (synth) {
            activeMode = "speech";
            queue = buildQueue(BRIEFING_CHAPTERS, lastScope, langKeyOf());
            launchSpeech(0, tok);
          } else {
            fail("autoplay_blocked");
          }
        });
      }
    };

    if (seekSec > 0.05) {
      audioEl.addEventListener("loadedmetadata", applySeekAndPlay, { once: true });
      audioEl.load();
    } else {
      applySeekAndPlay();
    }
  }

  /* ---------------- Tier 2: Guarded Web Speech Fallback ---------------- */
  function speakAt(idx, retryMode, tok) {
    if (tok !== token || !speaking || paused) return;
    if (idx >= queue.length) { finish(); return; }
    cursor = idx;
    activeMode = "speech";
    const item = queue[idx];
    const lang = activeLang;
    const u = new SpeechSynthesisUtterance(item.text);
    activeUtterance = u;
    u.lang = lang;
    u.rate = clamp(lang.startsWith("zh") ? speechRate : speechRate * 1.02, 0.75, 1.5);
    u.pitch = 1.0;
    u.volume = 1.0;
    const useLocal = retryMode === 1 || preferLocal;
    const pref = selectedVoiceName.startsWith(STUDIO_VOICE_PREFIX) ? "" : selectedVoiceName;
    const v = retryMode >= 2 ? null : pickVoiceFrom(synth.getVoices() || [], lang, useLocal, pref);
    if (v) u.voice = v;
    activeVoiceName = v ? String(v.name || "") : "browser-default";
    emit();
    triggerCueFor(item);

    let started = false, settled = false;
    const advance = () => {
      if (settled || tok !== token || paused) return;
      settled = true; clearTimers(); activeUtterance = null;
      chunkTimer = setTimeout(() => speakAt(idx + 1, 0, tok), 60);
    };
    const retryOrFail = reason => {
      if (settled || tok !== token) return;
      settled = true; clearTimers(); cancelSynth();
      if (retryMode === 0 && v && !v.localService) {
        preferLocal = true; chunkTimer = setTimeout(() => speakAt(idx, 1, tok), 70); return;
      }
      if (retryMode < 2 && v) {
        chunkTimer = setTimeout(() => speakAt(idx, 2, tok), 70); return;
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

    startGuardTimer = setTimeout(() => {
      if (started || settled || tok !== token || paused) return;
      if (synth.speaking) { started = true; return; }
      retryOrFail("start_timeout");
    }, 2400);
    const guardMs = clamp(item.text.length * 340 + 4200, 6500, 16500);
    watchdogTimer = setTimeout(() => {
      if (settled || tok !== token || paused) return;
      if (!synth.speaking && !synth.pending) { advance(); return; }
      try { synth.resume(); } catch {}
      stallTimer = setTimeout(() => { if (!settled && tok === token && !paused) advance(); }, 4000);
    }, guardMs);

    try {
      if (synth.paused) synth.resume();
      synth.speak(u);
    } catch {
      fail("speak_exception");
    }
  }

  function launchSpeech(idx, tok) {
    if (!synth) { fail("unsupported"); return; }
    const voices = synth.getVoices() || [];
    if (!voices.length && !voicesReady) {
      let fired = false;
      const go = () => { if (fired || tok !== token || paused) return; fired = true; speakAt(idx, 0, tok); };
      try { synth.addEventListener?.("voiceschanged", go, { once: true }); } catch {}
      chunkTimer = setTimeout(go, 300);
    } else speakAt(idx, 0, tok);
  }

  function play(scope = ALL_CHAPTER_ID) {
    if (!synth && !canUseStudioAudio) {
      error = "unsupported"; status = "error"; emit(); try { onError("unsupported"); } catch {} return false;
    }
    const langKey = langKeyOf();
    const fallbackQueue = buildQueue(BRIEFING_CHAPTERS, scope, langKey);
    if (!fallbackQueue.length) return false;
    const tok = ++token;
    clearTimers(); stopStudioAudio();
    const needCancel = !!(synth && (synth.speaking || synth.pending));
    if (needCancel) cancelSynth();

    lastScope = scope; activeLang = targetLang(); preferLocal = false; error = "";
    speaking = true; paused = false; status = "playing"; activeVoiceName = "";

    const tryStudio = m => {
      if (tok !== token || !speaking || paused) return;
      const built = wantsStudioVoice() ? buildStudioQueue(m, scope, langKey) : null;
      if (built && built.tracks.length) {
        studioChapters = built.tracks;
        queue = built.flat;
        cursor = 0;
        activeMode = "studio";
        activeVoiceName = built.tracks[0].track.voiceLabel || "Studio Neural";
        emit();
        triggerCueFor(queue[0]);
        playStudioTrack(0, 0, tok);
      } else {
        queue = fallbackQueue; cursor = 0; activeMode = "speech";
        emit();
        if (needCancel) chunkTimer = setTimeout(() => launchSpeech(0, tok), 80);
        else launchSpeech(0, tok);
      }
    };

    if (wantsStudioVoice()) {
      if (manifest) {
        tryStudio(manifest);
      } else {
        queue = fallbackQueue; cursor = 0; activeMode = "studio";
        emit();
        loadManifest().then(m => tryStudio(m));
      }
    } else {
      queue = fallbackQueue; cursor = 0; activeMode = "speech";
      emit();
      if (needCancel) chunkTimer = setTimeout(() => launchSpeech(0, tok), 80);
      else launchSpeech(0, tok);
    }
    return true;
  }

  function jumpTo(nextIdx) {
    if (!queue.length) return false;
    const target = clamp(nextIdx, 0, queue.length - 1);
    const item = queue[target];
    if (activeMode === "studio" && audioEl && studioChapters.length && item && typeof item.chapterTrackIdx === "number") {
      const tok = token;
      cursor = target;
      emit();
      triggerCueFor(item);
      if (item.chapterTrackIdx === studioChapterIdx) {
        try { audioEl.currentTime = item.start || 0; } catch {}
        if (!paused) { radioChain.resume(); audioEl.play().catch(() => {}); }
      } else {
        const nextTok = ++token;
        if (!paused) playStudioTrack(item.chapterTrackIdx, item.start || 0, nextTok);
        else studioChapterIdx = item.chapterTrackIdx;
      }
      return true;
    }
    if (!synth) return false;
    const tok = ++token;
    clearTimers(); cancelSynth();
    cursor = target;
    if (paused) { emit(); return true; }
    speaking = true; status = "playing"; error = "";
    chunkTimer = setTimeout(() => launchSpeech(target, tok), 65);
    return true;
  }

  function prev() { return speaking ? jumpTo(cursor - 1) : false; }
  function next() { return speaking ? jumpTo(cursor + 1) : false; }

  function setRate(rate) {
    speechRate = clamp(Number(rate) || 1.0, 0.85, 1.25);
    try { localStorage.setItem(rateStorageKey, speechRate.toFixed(2)); } catch {}
    if (activeMode === "studio" && audioEl) {
      try { audioEl.playbackRate = speechRate; } catch {}
    }
    emit();
    return speechRate;
  }

  function setVoiceName(name) {
    selectedVoiceName = String(name || "");
    try { localStorage.setItem(voiceStorageKey, selectedVoiceName); } catch {}
    if (speaking && !paused) {
      const wantStudio = wantsStudioVoice();
      if (wantStudio && activeMode !== "studio") {
        play(lastScope);
        return selectedVoiceName;
      }
      if (!wantStudio && activeMode === "studio") {
        const curChapter = current()?.chapterId || lastScope;
        stopStudioAudio();
        if (synth) {
          const tok = ++token;
          queue = buildQueue(BRIEFING_CHAPTERS, curChapter, langKeyOf());
          cursor = 0;
          activeMode = "speech";
          emit();
          launchSpeech(0, tok);
          return selectedVoiceName;
        }
      }
      if (activeMode === "speech" && synth) {
        const tok = ++token;
        clearTimers(); cancelSynth();
        chunkTimer = setTimeout(() => launchSpeech(Math.max(0, cursor), tok), 60);
        return selectedVoiceName;
      }
    }
    emit();
    return selectedVoiceName;
  }

  function pause() {
    if (!speaking || paused) return false;
    paused = true; status = "paused";
    if (activeMode === "studio" && audioEl) {
      try { audioEl.pause(); } catch {}
    } else {
      token++; clearTimers(); cancelSynth(); activeUtterance = null;
    }
    emit();
    return true;
  }

  function resume() {
    if (!speaking || !paused) return false;
    paused = false; status = "playing"; error = "";
    if (activeMode === "studio" && audioEl) {
      radioChain.resume();
      const item = current();
      const needReload = !audioEl.src || (item && typeof item.chapterTrackIdx === "number" && item.chapterTrackIdx !== loadedTrackIdx);
      if (!needReload) {
        audioEl.playbackRate = speechRate;
        audioEl.play().catch(() => {});
      } else if (item && typeof item.chapterTrackIdx === "number") {
        playStudioTrack(item.chapterTrackIdx, item.start || 0, ++token);
      }
      emit();
      return true;
    }
    const tok = ++token;
    emit();
    launchSpeech(Math.max(0, cursor), tok);
    return true;
  }

  function stop() {
    token++; clearTimers();
    if (synth) cancelSynth();
    stopStudioAudio();
    activeUtterance = null; activeMode = "none";
    const was = speaking;
    speaking = false; paused = false; status = "idle"; error = "";
    queue = []; cursor = -1;
    emit();
    return was;
  }

  function toggle(scope = lastScope) {
    if (speaking) return paused ? resume() : pause();
    return play(scope);
  }
  function setScope(scope) { lastScope = scope; return play(scope); }
  function progressPercent() { return snapshot().progress; }

  return {
    supported: !!(synth || canUseStudioAudio), play, toggle, pause, resume, stop, prev, next,
    setRate, setVoiceName, listVoices, setScope, getState: snapshot, progressPercent
  };
}
