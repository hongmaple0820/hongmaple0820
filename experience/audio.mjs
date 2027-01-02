// Warm procedural WebAudio soundscape & broadcast mastering engine for HongMaple's worlds.
// Adapted from MapleSky's SoundEngine & RadioAudioPipeline:
//   · 5-second seamless cosine-crossfaded white / pink / brown noise buffers (zero loop clicks)
//   · Broadcast mastering chain: warm low-shelf EQ + gentle high-shelf de-harsh + compressor
//   · Darkened hall impulse reverb for natural space
//   · Per-world evolving ambient beds with fixed 1D chord pads (never harsh, never silent)
//   · Cinema firework acoustics (deep sub-bloom + warm crackling embers, zero 4.6kHz hiss)
//   · Broadcast start/end pentatonic jingles and smooth ducking during voice narration.

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rnd = (a, b) => a + Math.random() * (b - a);

const PENTA = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
const PENTA_HI = [523.25, 587.33, 659.25, 783.99, 880.0];

// Flat 1D frequency arrays per chord so layerPad never passes an array to osc.frequency.value.
const AMBIENCE = {
  maple: {
    noise: [
      { kind: "pink", type: "bandpass", freq: 420, q: 0.65, gain: 0.042, lfoHz: 0.07, freqDepth: 120, gainDepth: 0.014 },
      { kind: "brown", type: "lowpass", freq: 185, q: 0.45, gain: 0.042, lfoHz: 0.05, freqDepth: 28, gainDepth: 0.01 }
    ],
    pad: [110, 164.81, 220, 329.63],
    events: ["leaf", "chime"]
  },
  newyear: {
    noise: [
      { kind: "brown", type: "lowpass", freq: 165, q: 0.45, gain: 0.048, lfoHz: 0.06, freqDepth: 22, gainDepth: 0.012 },
      { kind: "pink", type: "bandpass", freq: 520, q: 0.65, gain: 0.02, lfoHz: 0.08, freqDepth: 110, gainDepth: 0.007 }
    ],
    pad: [98, 146.83, 196, 293.66],
    events: ["chime", "sparkle"]
  },
  christmas: {
    // Hushed snowy velvet air (MapleSky acoustic rule: zero sharp rain hiss).
    noise: [
      { kind: "brown", type: "lowpass", freq: 210, q: 0.55, gain: 0.046, lfoHz: 0.05, freqDepth: 32, gainDepth: 0.01 },
      { kind: "pink", type: "bandpass", freq: 430, q: 2.2, gain: 0.024, lfoHz: 0.07, freqDepth: 90, gainDepth: 0.008 }
    ],
    pad: [130.81, 196, 246.94, 329.63],
    events: ["celesta", "sparkle"]
  },
  spring: {
    noise: [
      { kind: "pink", type: "bandpass", freq: 480, q: 0.65, gain: 0.036, lfoHz: 0.07, freqDepth: 120, gainDepth: 0.012 },
      { kind: "brown", type: "lowpass", freq: 175, q: 0.45, gain: 0.036, lfoHz: 0.05, freqDepth: 25, gainDepth: 0.008 }
    ],
    pad: [130.81, 164.81, 196, 293.66],
    events: ["pluck", "chime"]
  },
  lantern: {
    noise: [
      { kind: "pink", type: "bandpass", freq: 580, q: 0.85, gain: 0.034, lfoHz: 0.14, freqDepth: 140, gainDepth: 0.012 },
      { kind: "brown", type: "lowpass", freq: 185, q: 0.45, gain: 0.038, lfoHz: 0.07, freqDepth: 28, gainDepth: 0.01 }
    ],
    pad: [146.83, 220, 293.66],
    events: ["pluck", "water"]
  },
  mayday: {
    noise: [
      { kind: "brown", type: "lowpass", freq: 210, q: 0.5, gain: 0.038, lfoHz: 0.06, freqDepth: 34, gainDepth: 0.009 },
      { kind: "pink", type: "bandpass", freq: 700, q: 1.0, gain: 0.018, lfoHz: 0.1, freqDepth: 130, gainDepth: 0.006 }
    ],
    pad: [98, 146.83, 220, 293.66],
    events: ["tick", "chime"]
  },
  dragonboat: {
    noise: [
      { kind: "brown", type: "lowpass", freq: 260, q: 0.6, gain: 0.048, lfoHz: 0.12, freqDepth: 75, gainDepth: 0.018 },
      { kind: "pink", type: "bandpass", freq: 620, q: 0.85, gain: 0.036, lfoHz: 0.18, freqDepth: 160, gainDepth: 0.014 }
    ],
    pad: [110, 146.83, 196],
    events: ["drum", "water"]
  },
  midautumn: {
    noise: [
      { kind: "brown", type: "lowpass", freq: 180, q: 0.5, gain: 0.038, lfoHz: 0.05, freqDepth: 26, gainDepth: 0.01 },
      { kind: "pink", type: "bandpass", freq: 420, q: 0.8, gain: 0.022, lfoHz: 0.06, freqDepth: 85, gainDepth: 0.008 }
    ],
    pad: [130.81, 196, 261.63, 329.63],
    events: ["flute", "pluck"]
  },
  national: {
    noise: [
      { kind: "pink", type: "bandpass", freq: 440, q: 0.6, gain: 0.036, lfoHz: 0.06, freqDepth: 120, gainDepth: 0.012 },
      { kind: "brown", type: "lowpass", freq: 175, q: 0.45, gain: 0.04, lfoHz: 0.05, freqDepth: 26, gainDepth: 0.01 }
    ],
    pad: [110, 164.81, 220, 329.63],
    events: ["chime"]
  },
  works: {
    noise: [
      { kind: "brown", type: "lowpass", freq: 170, q: 0.45, gain: 0.032, lfoHz: 0.05, freqDepth: 24, gainDepth: 0.008 }
    ],
    pad: [87.31, 130.81, 196, 261.63],
    events: ["sparkle", "chime"]
  },
  globe: {
    noise: [
      { kind: "brown", type: "lowpass", freq: 165, q: 0.45, gain: 0.042, lfoHz: 0.05, freqDepth: 24, gainDepth: 0.01 },
      { kind: "pink", type: "bandpass", freq: 480, q: 0.6, gain: 0.024, lfoHz: 0.06, freqDepth: 110, gainDepth: 0.008 }
    ],
    pad: [110, 164.81, 246.94, 329.63],
    events: ["ping", "chime"]
  }
};

function crossfadeLoop(data, sr, fadeSeconds = 0.35) {
  const fadeLen = Math.min(Math.floor(sr * fadeSeconds), Math.floor(data.length / 4));
  for (let i = 0; i < fadeLen; i++) {
    const t = i / fadeLen;
    const wIn = Math.sin(t * Math.PI * 0.5);
    const wOut = Math.cos(t * Math.PI * 0.5);
    const tailIdx = data.length - fadeLen + i;
    const blended = data[i] * wIn + data[tailIdx] * wOut;
    data[i] = blended;
    data[tailIdx] = blended * wOut + data[i] * wIn;
  }
}

export function createAudioEngine({
  storageKey = "hm-experience-sound",
  volumeKey = "hm-experience-volume"
} = {}) {
  let ctx = null, compressor = null, warmEq = null, softAirEq = null, master = null;
  let sfxBus = null, ambientBus = null, reverb = null, reverbGain = null;
  let whiteBuf = null, pinkBuf = null, brownBuf = null;
  let enabled = true, unlocked = false, volume = 0.72;
  let lastExplosion = 0, chargeOsc = null, chargeGain = null;
  let sceneKind = "maple", ambientNodes = [], ambTimer = 0, nextEvent = 0, ducked = false;

  try {
    if (localStorage.getItem(storageKey) === "off") enabled = false;
    const savedVol = Number(localStorage.getItem(volumeKey));
    if (Number.isFinite(savedVol) && savedVol >= 0.1 && savedVol <= 1.4) volume = savedVol;
  } catch {}

  function makeNoiseBuffer(kind, seconds = 5) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * seconds);
    const buf = ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      if (kind === "white") {
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.65;
      } else if (kind === "pink") {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856;
          b4 = 0.55 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.016898;
          d[i] = clamp((b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11, -1, 1);
          b6 = w * 0.115926;
        }
      } else {
        let last = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          last = (last + 0.025 * w) / 1.025;
          d[i] = clamp(last * 3.5, -1, 1);
        }
      }
      crossfadeLoop(d, sr, 0.35);
    }
    return buf;
  }

  function makeImpulse(seconds = 2.8, decay = 3.2) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const n = (Math.random() * 2 - 1) * Math.pow(1 - t, decay);
        lp = lp * 0.72 + n * 0.28; // darkened velvet hall tail
        d[i] = lp * (1 - t * 0.3);
      }
    }
    return buf;
  }

  function ensure() {
    if (ctx) return ctx;
    const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return null;
    try {
      ctx = new AC();
      warmEq = ctx.createBiquadFilter();
      warmEq.type = "lowshelf"; warmEq.frequency.value = 180; warmEq.gain.value = 2.4;

      softAirEq = ctx.createBiquadFilter();
      softAirEq.type = "highshelf"; softAirEq.frequency.value = 5600; softAirEq.gain.value = -3.8;

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -16; compressor.knee.value = 20;
      compressor.ratio.value = 3.2; compressor.attack.value = 0.008; compressor.release.value = 0.24;

      master = ctx.createGain();
      master.gain.value = enabled ? volume : 0.0001;

      warmEq.connect(softAirEq);
      softAirEq.connect(compressor);
      compressor.connect(master);
      master.connect(ctx.destination);

      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.88; sfxBus.connect(warmEq);
      ambientBus = ctx.createGain(); ambientBus.gain.value = ducked ? 0.18 : 1; ambientBus.connect(warmEq);

      reverb = ctx.createConvolver(); reverb.buffer = makeImpulse();
      reverbGain = ctx.createGain(); reverbGain.gain.value = 0.38;
      reverb.connect(reverbGain); reverbGain.connect(warmEq);

      whiteBuf = makeNoiseBuffer("white");
      pinkBuf = makeNoiseBuffer("pink");
      brownBuf = makeNoiseBuffer("brown");
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function noiseBuf(kind) {
    return kind === "pink" ? pinkBuf : kind === "brown" ? brownBuf : whiteBuf;
  }

  function unlock() {
    unlocked = true;
    const c = ensure();
    if (!c) return;
    if (c.state === "suspended") c.resume().catch(() => {});
    if (enabled) startAmbient();
  }

  function setEnabled(v) {
    enabled = !!v;
    try { localStorage.setItem(storageKey, enabled ? "on" : "off"); } catch {}
    if (ctx) {
      const t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(enabled ? volume : 0.0001, t, 0.08);
    }
    if (enabled) {
      if (unlocked) {
        const c = ensure();
        if (c && c.state === "suspended") c.resume().catch(() => {});
        startAmbient();
      }
    } else stopAmbient();
    return enabled;
  }

  function setVolume(v) {
    volume = clamp(Number(v) || 0.72, 0.1, 1.4);
    try { localStorage.setItem(volumeKey, volume.toFixed(2)); } catch {}
    if (ctx && enabled) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(volume, ctx.currentTime, 0.08);
    }
    return volume;
  }

  function getVolume() { return volume; }
  function toggle() { return setEnabled(!enabled); }
  function ready() { return !!ctx && enabled && ctx.state === "running"; }
  function state() {
    return {
      enabled, unlocked, volume,
      context: ctx ? ctx.state : "none",
      scene: sceneKind,
      ambient: ambientNodes.length > 0,
      ducked
    };
  }

  function duck(level = 0.18) {
    ducked = level < 0.95;
    if (!ctx || !ambientBus) return;
    const t = ctx.currentTime;
    ambientBus.gain.cancelScheduledValues(t);
    ambientBus.gain.setTargetAtTime(clamp(level, 0.02, 1), t, 0.16);
  }
  function unduck() { duck(1); }

  function connectOut(node, pan = 0, send = 0) {
    if (ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = clamp(pan || 0, -1, 1);
      node.connect(panner);
      panner.connect(sfxBus);
      if (send > 0) {
        const sg = ctx.createGain();
        sg.gain.value = send;
        panner.connect(sg);
        sg.connect(reverb);
      }
      return panner;
    }
    node.connect(sfxBus);
    if (send > 0) {
      const sg = ctx.createGain();
      sg.gain.value = send;
      node.connect(sg);
      sg.connect(reverb);
    }
    return null;
  }

  function noise({ buffer = "pink", type = "lowpass", freq = 1000, endFreq = null, q = 0.8, peak = 0.18, attack = 0.008, decay = 0.4, pan = 0, when = 0, send = 0 }) {
    if (!ready()) return;
    try {
      const t = ctx.currentTime + when;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf(buffer);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(Math.max(30, freq), t);
      if (endFreq) filter.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + attack + decay);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
      src.connect(filter); filter.connect(gain); connectOut(gain, pan, send);
      src.start(t, Math.random() * 3.5);
      src.stop(t + attack + decay + 0.08);
    } catch {}
  }

  function tone({ wave = "sine", freq = 440, endFreq = null, peak = 0.15, attack = 0.008, decay = 0.35, pan = 0, when = 0, send = 0, detune = 0 }) {
    if (!ready()) return;
    try {
      const t = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(Math.max(20, freq), t);
      if (detune) osc.detune.value = detune;
      if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + attack + decay);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
      osc.connect(gain); connectOut(gain, pan, send);
      osc.start(t);
      osc.stop(t + attack + decay + 0.08);
    } catch {}
  }

  function bell(freq, { peak = 0.055, decay = 1.6, pan = 0, when = 0, send = 0.65, partial = 2.0 } = {}) {
    tone({ wave: "sine", freq, peak, attack: 0.006, decay, pan, when, send });
    tone({ wave: "sine", freq: freq * partial, peak: peak * 0.18, attack: 0.005, decay: decay * 0.55, pan, when, send: send * 0.6 });
  }

  function pluck(freq, { peak = 0.058, decay = 1.35, pan = 0, when = 0 } = {}) {
    if (!ready()) return;
    try {
      const t = ctx.currentTime + when;
      const osc = ctx.createOscillator(); osc.type = "triangle"; osc.frequency.setValueAtTime(freq, t);
      const osc2 = ctx.createOscillator(); osc2.type = "sine"; osc2.frequency.setValueAtTime(freq * 2.002, t);
      const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.Q.value = 0.65;
      filter.frequency.setValueAtTime(Math.min(3400, freq * 4.5), t);
      filter.frequency.exponentialRampToValueAtTime(Math.max(220, freq * 1.4), t + decay * 0.55);
      const g = ctx.createGain(), g2 = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(peak * 0.18, t + 0.008); g2.gain.exponentialRampToValueAtTime(0.0001, t + decay * 0.45);
      osc.connect(filter); osc2.connect(g2); g2.connect(filter); filter.connect(g);
      connectOut(g, pan, 0.7);
      osc.start(t); osc2.start(t); osc.stop(t + decay + 0.06); osc2.stop(t + decay + 0.06);
    } catch {}
  }

  function stopAmbient() {
    if (ambTimer) { clearInterval(ambTimer); ambTimer = 0; }
    const t = ctx ? ctx.currentTime : 0;
    for (const n of ambientNodes) {
      try {
        if (n.gain) { n.gain.gain.cancelScheduledValues(t); n.gain.gain.setTargetAtTime(0.0001, t, 0.3); }
        setTimeout(() => { try { n.stop?.(); n.disconnect?.(); } catch {} }, 1300);
      } catch {}
    }
    ambientNodes = [];
  }

  function layerNoise({ kind = "pink", type = "bandpass", freq = 500, q = 0.65, gain = 0.04, pan = 0, lfoHz = 0.08, freqDepth = 110, gainDepth = 0.012 }) {
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf(kind); src.loop = true;
      const filter = ctx.createBiquadFilter(); filter.type = type; filter.Q.value = q; filter.frequency.value = freq;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 2.2);
      const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (panner) panner.pan.value = clamp(pan, -1, 1);
      src.connect(filter); filter.connect(g);
      if (panner) { g.connect(panner); panner.connect(ambientBus); } else g.connect(ambientBus);
      if (lfoHz > 0) {
        const lfo = ctx.createOscillator(); lfo.frequency.value = lfoHz; lfo.start(t);
        const fg = ctx.createGain(); fg.gain.value = freqDepth; lfo.connect(fg); fg.connect(filter.frequency);
        const lfo2 = ctx.createOscillator(); lfo2.frequency.value = lfoHz * 0.71; lfo2.start(t);
        const gg = ctx.createGain(); gg.gain.value = gainDepth; lfo2.connect(gg); gg.connect(g.gain);
        ambientNodes.push({ stop() { try { lfo.stop(); lfo2.stop(); } catch {} }, disconnect() { try { lfo.disconnect(); lfo2.disconnect(); fg.disconnect(); gg.disconnect(); } catch {} } });
      }
      src.start(t, Math.random() * 3);
      ambientNodes.push({ gain: g, stop() { try { src.stop(); } catch {} }, disconnect() { try { src.disconnect(); filter.disconnect(); g.disconnect(); panner?.disconnect(); } catch {} } });
    } catch {}
  }

  // Fixed pad synthesis: accepts a flat 1D array of valid numeric frequencies.
  function layerPad(notes, { gain = 0.015, type = "sine", lfoHz = 0.09 } = {}) {
    if (!ctx || !Array.isArray(notes)) return;
    notes.forEach((rawFreq, i) => {
      const f = Number(rawFreq);
      if (!Number.isFinite(f) || f < 30) return;
      try {
        const t = ctx.currentTime;
        const osc = ctx.createOscillator(); osc.type = type; osc.frequency.value = f;
        const osc2 = ctx.createOscillator(); osc2.type = "triangle"; osc2.frequency.value = f * 0.998;
        const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 640; filter.Q.value = 0.4;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain * (1 - i * 0.14), t + 3.0);
        const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        if (panner) panner.pan.value = i % 2 ? 0.32 : -0.32;
        const lfo = ctx.createOscillator(); lfo.frequency.value = lfoHz + i * 0.029;
        const lg = ctx.createGain(); lg.gain.value = gain * 0.28; lfo.connect(lg); lg.connect(g.gain);
        osc.connect(filter); osc2.connect(filter); filter.connect(g);
        if (panner) { g.connect(panner); panner.connect(ambientBus); } else g.connect(ambientBus);
        osc.start(t); osc2.start(t); lfo.start(t);
        ambientNodes.push({
          gain: g,
          stop() { try { osc.stop(); osc2.stop(); lfo.stop(); } catch {} },
          disconnect() { try { osc.disconnect(); osc2.disconnect(); filter.disconnect(); g.disconnect(); lfo.disconnect(); lg.disconnect(); panner?.disconnect(); } catch {} }
        });
      } catch {}
    });
  }

  function ambEvent() {
    if (!ready()) return;
    const list = AMBIENCE[sceneKind]?.events || [];
    if (!list.length) return;
    const pick = list[Math.floor(Math.random() * list.length)];
    const pan = rnd(-0.55, 0.55);
    if (pick === "leaf") noise({ buffer: "pink", type: "bandpass", freq: rnd(1000, 1750), q: 1.0, peak: 0.03, attack: 0.09, decay: rnd(0.45, 0.85), pan, send: 0.35 });
    else if (pick === "chime") bell(PENTA[Math.floor(Math.random() * PENTA.length)] * 2, { peak: 0.022, decay: 2.3, pan, send: 0.82 });
    else if (pick === "sparkle") bell(PENTA_HI[Math.floor(Math.random() * PENTA_HI.length)], { peak: 0.016, decay: 1.8, pan, send: 0.85, partial: 2.0 });
    else if (pick === "celesta") bell(PENTA_HI[Math.floor(Math.random() * PENTA_HI.length)], { peak: 0.026, decay: 1.9, pan, send: 0.78, partial: 2.0 });
    else if (pick === "pluck") pluck(PENTA[Math.floor(Math.random() * PENTA.length)], { peak: 0.034, decay: 1.6, pan });
    else if (pick === "water") tone({ wave: "sine", freq: rnd(380, 500), endFreq: rnd(190, 240), peak: 0.024, attack: 0.015, decay: 0.36, pan, send: 0.55 });
    else if (pick === "tick") noise({ buffer: "pink", type: "bandpass", freq: rnd(1100, 1500), q: 2.2, peak: 0.018, attack: 0.005, decay: 0.09, pan: rnd(-0.3, 0.3) });
    else if (pick === "drum") tone({ wave: "sine", freq: 76, endFreq: 42, peak: 0.075, attack: 0.012, decay: 0.48, pan: rnd(-0.2, 0.2), send: 0.4 });
    else if (pick === "flute") {
      const f = PENTA[Math.floor(Math.random() * 4)];
      tone({ wave: "sine", freq: f, peak: 0.024, attack: 0.14, decay: 1.7, pan, send: 0.88 });
      tone({ wave: "sine", freq: f * 2, peak: 0.007, attack: 0.18, decay: 1.2, pan, send: 0.88 });
    } else if (pick === "ping") bell(PENTA[Math.floor(Math.random() * 4) + 2], { peak: 0.02, decay: 2.0, pan, send: 0.85, partial: 2.0 });
  }

  function startAmbient() {
    if (!ctx || !enabled || ambientNodes.length) return;
    const spec = AMBIENCE[sceneKind] || AMBIENCE.maple;
    for (const n of spec.noise) layerNoise(n);
    if (spec.pad) layerPad(spec.pad, { gain: 0.018 });
    nextEvent = performance.now() + rnd(1600, 3600);
    if (!ambTimer) {
      ambTimer = setInterval(() => {
        if (!ready()) return;
        if (performance.now() >= nextEvent) {
          nextEvent = performance.now() + rnd(3200, 7400);
          ambEvent();
        }
      }, 500);
    }
  }

  function setScene(kind) {
    sceneKind = AMBIENCE[kind] ? kind : "maple";
    if (ambientNodes.length) {
      stopAmbient();
      if (unlocked && enabled) setTimeout(() => { if (unlocked && enabled) startAmbient(); }, 120);
    } else if (unlocked && enabled) startAmbient();
  }

  // Smooth cinematic rocket ascent (velvet air rush, no shrill whistle).
  function rocket(pan = 0) {
    if (!ready()) return;
    noise({ buffer: "pink", type: "bandpass", freq: rnd(320, 420), endFreq: rnd(1150, 1550), q: 1.4, peak: 0.062, attack: 0.16, decay: 1.0, pan, send: 0.35 });
  }

  // Warm layered firework bloom: deep chest thump + low-passed air burst + gentle stereo crackle.
  function explosion(pan = 0, { size = 1, kind = 0 } = {}) {
    if (!ready()) return;
    const now = performance.now(), gap = now - lastExplosion;
    lastExplosion = now;
    const damp = gap < 120 ? 0.42 : gap < 260 ? 0.7 : 1;
    const s = clamp(size, 0.5, 2.2), tune = 1 - (kind % 5) * 0.04;
    tone({ wave: "sine", freq: 78 * tune, endFreq: 30, peak: 0.28 * s * damp, attack: 0.012, decay: 0.62 + s * 0.14, pan: pan * 0.4, send: 0.3 });
    noise({ buffer: "brown", type: "lowpass", freq: 340 * tune, endFreq: 85, q: 0.6, peak: 0.24 * s * damp, attack: 0.01, decay: 1.1, pan, send: 0.45 });
    noise({ buffer: "pink", type: "lowpass", freq: 1350 * tune, endFreq: 210, q: 0.7, peak: 0.16 * s * damp, attack: 0.008, decay: 0.48, pan, send: 0.4 });
    const pops = 3 + Math.floor(s * 3);
    for (let i = 0; i < pops; i++) {
      noise({ buffer: "pink", type: "bandpass", freq: rnd(1200, 2600), q: 1.6, peak: rnd(0.014, 0.028) * damp, attack: 0.005, decay: rnd(0.08, 0.18), pan: clamp(pan + rnd(-0.5, 0.5), -1, 1), when: rnd(0.14, 0.55 + s * 0.25), send: 0.55 });
    }
  }

  function broadcastJingle(kind = "start") {
    if (!ready()) return;
    const notes = kind === "start" ? [329.63, 392.0, 523.25] : [523.25, 392.0, 329.63];
    notes.forEach((f, i) => bell(f, { peak: 0.042 - i * 0.005, decay: 1.35 + i * 0.2, pan: (i - 1) * 0.2, when: i * 0.11, send: 0.78 }));
  }

  function leafShake() {
    if (!ready()) return;
    for (let i = 0; i < 3; i++) {
      noise({ buffer: "pink", type: "bandpass", freq: rnd(900, 1550), endFreq: rnd(1300, 2000), q: 1.1, peak: 0.068 - i * 0.012, attack: 0.07, decay: rnd(0.5, 0.85), pan: rnd(-0.5, 0.5), when: i * 0.08, send: 0.4 });
    }
  }
  function snowShower() {
    if (!ready()) return;
    noise({ buffer: "pink", type: "bandpass", freq: 1650, endFreq: 950, q: 0.8, peak: 0.036, attack: 0.2, decay: 1.2, send: 0.55 });
    [523.25, 659.25, 783.99].forEach((f, i) => bell(f, { peak: 0.028, decay: 1.4, pan: rnd(-0.35, 0.35), when: i * 0.1, send: 0.82 }));
  }
  function ripple(pan = 0) {
    if (!ready()) return;
    tone({ wave: "sine", freq: rnd(480, 560), endFreq: rnd(220, 280), peak: 0.065, attack: 0.01, decay: 0.38, pan, send: 0.55 });
    tone({ wave: "sine", freq: rnd(720, 840), endFreq: rnd(380, 460), peak: 0.024, attack: 0.008, decay: 0.25, pan: clamp(pan + 0.12, -1, 1), when: 0.08, send: 0.6 });
  }
  function sonar(pan = 0) {
    if (!ready()) return;
    bell(659.25, { peak: 0.048, decay: 2.0, pan, send: 0.9, partial: 2.0 });
    tone({ wave: "sine", freq: 987.77, peak: 0.016, attack: 0.03, decay: 1.5, pan, when: 0.14, send: 0.9 });
  }
  function gearClick() {
    if (!ready()) return;
    for (let i = 0; i < 3; i++) {
      tone({ wave: "triangle", freq: rnd(360, 430) - i * 22, endFreq: rnd(260, 310), peak: 0.042 * (1 - i * 0.2), attack: 0.006, decay: 0.1, when: i * 0.09, send: 0.3 });
    }
  }
  function chime() {
    if (!ready()) return;
    [392.0, 493.88, 587.33, 783.99].forEach((f, i) => bell(f, { peak: 0.044 - i * 0.005, decay: 1.55 + i * 0.18, pan: i % 2 ? 0.22 : -0.22, when: i * 0.085, send: 0.78 }));
  }
  function cardOpen() {
    if (!ready()) return;
    bell(440, { peak: 0.036, decay: 0.75, send: 0.65, partial: 2 });
    bell(587.33, { peak: 0.032, decay: 1.0, when: 0.075, send: 0.75, partial: 2 });
  }
  function cardClose() {
    if (!ready()) return;
    bell(523.25, { peak: 0.028, decay: 0.6, send: 0.65, partial: 2 });
    bell(392.0, { peak: 0.024, decay: 0.8, when: 0.06, send: 0.7, partial: 2 });
  }
  function tick() {
    if (!ready()) return;
    tone({ wave: "sine", freq: 660, endFreq: 480, peak: 0.028, attack: 0.005, decay: 0.075, send: 0.28 });
  }
  function whoosh() {
    if (!ready()) return;
    noise({ buffer: "pink", type: "bandpass", freq: 260, endFreq: 960, q: 1.1, peak: 0.048, attack: 0.2, decay: 0.65, send: 0.45 });
    tone({ wave: "sine", freq: 196, endFreq: 293.66, peak: 0.015, attack: 0.14, decay: 0.65, send: 0.55 });
  }

  function startCharge() {
    if (!ready()) return;
    try {
      if (chargeOsc) return;
      chargeOsc = ctx.createOscillator(); chargeOsc.type = "triangle"; chargeOsc.frequency.value = 146;
      const sub = ctx.createOscillator(); sub.type = "sine"; sub.frequency.value = 73;
      const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 620;
      chargeGain = ctx.createGain(); chargeGain.gain.value = 0.0001;
      chargeOsc.connect(filter); sub.connect(filter); filter.connect(chargeGain); chargeGain.connect(sfxBus);
      const sg = ctx.createGain(); sg.gain.value = 0.28; chargeGain.connect(sg); sg.connect(reverb);
      chargeOsc.start(); sub.start(); chargeOsc.userDataSub = sub;
    } catch { chargeOsc = null; }
  }
  function updateCharge(level) {
    if (!chargeOsc || !chargeGain || !ctx) return;
    try {
      const t = ctx.currentTime, l = clamp(level, 0, 1);
      chargeOsc.frequency.setTargetAtTime(146 + l * 320, t, 0.06);
      chargeGain.gain.setTargetAtTime(0.0001 + l * 0.022, t, 0.06);
    } catch {}
  }
  function stopCharge() {
    if (!chargeOsc) return;
    try {
      const t = ctx.currentTime, osc = chargeOsc, gain = chargeGain, sub = osc.userDataSub;
      chargeOsc = null; chargeGain = null;
      gain.gain.setTargetAtTime(0.0001, t, 0.05);
      setTimeout(() => { try { osc.stop(); sub?.stop(); gain.disconnect(); } catch {} }, 260);
    } catch { chargeOsc = null; chargeGain = null; }
  }

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && unlocked && enabled && ctx && ctx.state === "running" && !ambientNodes.length) startAmbient();
    });
  }

  return {
    unlock, setEnabled, setVolume, getVolume, toggle, state,
    duck, unduck, setScene, broadcastJingle,
    rocket, explosion, leafShake, snowShower, ripple, sonar,
    gearClick, chime, cardOpen, cardClose, tick, whoosh,
    startCharge, updateCharge, stopCharge
  };
}
