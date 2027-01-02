import { mkdir, writeFile, readFile, rm, stat, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFile, execFileSync } from "node:child_process";
import { promisify } from "node:util";
import { resolve } from "node:path";
import { BRIEFING_CHAPTERS, scriptOf } from "../src/engines/briefing-data.mjs";
import { splitSpeechChunks } from "../src/engines/voice.mjs";

const execFileAsync = promisify(execFile);
const outDir = resolve("public/audio");
const tmpDir = resolve("artifacts/_tts_tmp");
const FFMPEG_CANDIDATES = [
  process.env.FFMPEG_BIN,
  "C:\\Users\\Administrator\\.workbuddy\\bin\\ffmpeg.exe",
  "C:\\Users\\Administrator\\AppData\\Local\\Microsoft\\WinGet\\Links\\ffmpeg.exe",
  "ffmpeg.exe",
  "ffmpeg"
].filter(Boolean);

const FFMPEG_BIN = FFMPEG_CANDIDATES.find(p => {
  if (p.includes("\\") && !existsSync(p)) return false;
  try {
    execFileSync(p, ["-version"], { stdio: "ignore", windowsHide: true, timeout: 5000 });
    return true;
  } catch {
    return false;
  }
}) || "ffmpeg";
console.log(`Using ffmpeg: ${FFMPEG_BIN}`);

await mkdir(outDir, { recursive: true });
await mkdir(tmpDir, { recursive: true });

const VOICES = {
  zh: { voice: "zh-CN-XiaoxiaoNeural", rate: "+0%", label: "晓晓 · 神经网络电台女声" },
  en: { voice: "en-US-AriaNeural", rate: "+0%", label: "Aria · Neural Broadcast" }
};

function parseVttTime(ts) {
  const parts = ts.trim().split(":");
  if (parts.length === 3) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2].replace(",", "."));
  }
  return Number(parts[0]) * 60 + Number(parts[1].replace(",", "."));
}

function parseSrtOrVtt(raw) {
  const entries = [];
  const blocks = raw.replace(/\r/g, "").split(/\n\n+/);
  for (const b of blocks) {
    const lines = b.split("\n").map(l => l.trim()).filter(Boolean);
    const timeLine = lines.find(l => l.includes("-->"));
    if (!timeLine) continue;
    const [a, c] = timeLine.split("-->");
    const textIdx = lines.indexOf(timeLine) + 1;
    const text = lines.slice(textIdx).join(" ").trim();
    if (!text) continue;
    entries.push({ start: +parseVttTime(a).toFixed(2), end: +parseVttTime(c).toFixed(2), text });
  }
  return entries;
}

async function probeDuration(filePath, fallbackVtt = []) {
  try {
    const { stderr } = await execFileAsync(FFMPEG_BIN, ["-i", filePath, "-f", "null", "-"], { windowsHide: true });
    const m = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(stderr);
    if (m) return +(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])).toFixed(2);
  } catch (e) {
    const m = /Duration:\s*(\d+):(\d+):([\d.]+)/.exec(e.stderr || "");
    if (m) return +(Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])).toFixed(2);
  }
  return fallbackVtt.length ? fallbackVtt[fallbackVtt.length - 1].end : 30;
}

function mapChunksToTimeline(chunks, duration) {
  const weights = chunks.map(c => Math.max(4, c.replace(/\s+/g, "").length + (/[。！？.!?]$/.test(c) ? 3 : 1)));
  const totalW = weights.reduce((s, w) => s + w, 0) || 1;
  let acc = 0;
  return chunks.map((text, idx) => {
    const start = +(acc / totalW * duration).toFixed(2);
    acc += weights[idx];
    const end = idx === chunks.length - 1 ? duration : +(acc / totalW * duration).toFixed(2);
    return { text, start, end };
  });
}

const manifest = { generatedAt: new Date().toISOString(), voices: VOICES, tracks: {} };

for (const lang of ["zh", "en"]) {
  manifest.tracks[lang] = {};
  for (const ch of BRIEFING_CHAPTERS) {
    const text = scriptOf(ch, lang);
    const id = `${lang}-${ch.id}`;
    const rawMp3 = resolve(tmpDir, `${id}.raw.mp3`);
    const subVtt = resolve(tmpDir, `${id}.vtt`);
    const finalMp3 = resolve(outDir, `${id}.mp3`);
    const txtFile = resolve(tmpDir, `${id}.txt`);
    await writeFile(txtFile, text, "utf8");

    console.log(`Synthesizing ${id} (${VOICES[lang].voice})...`);
    const needsFetch = !existsSync(rawMp3) || (await stat(rawMp3)).size < 8000;
    if (needsFetch) {
      const proxyUrl = process.env.EDGE_TTS_PROXY || process.env.HTTPS_PROXY || process.env.HTTP_PROXY || "";
      const args = [
        "edge-tts",
        "--voice", VOICES[lang].voice,
        "--rate", VOICES[lang].rate,
        "--file", txtFile,
        "--write-media", rawMp3,
        "--write-subtitles", subVtt
      ];
      if (proxyUrl) args.push("--proxy", proxyUrl);
      let lastErr = null;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          await execFileAsync("uvx", args, { windowsHide: true, timeout: 60000 });
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          console.log(`  attempt ${attempt} failed for ${id}, retrying...`);
          await new Promise(r => setTimeout(r, 1000 * attempt));
        }
      }
      if (lastErr) throw lastErr;
    } else {
      console.log(`  reusing cached ${rawMp3}`);
    }

    // Compress cleanly with gentle broadcast loudness normalization & mono 48kbps
    try {
      await execFileAsync(FFMPEG_BIN, [
        "-y", "-i", rawMp3,
        "-ac", "1", "-ar", "24000",
        "-af", "highpass=f=65,lowpass=f=10500,dynaudnorm=f=150:g=11:p=0.92",
        "-b:a", "48k",
        finalMp3
      ], { windowsHide: true, timeout: 30000 });
    } catch {
      await copyFile(rawMp3, finalMp3);
    }

    let vttCues = [];
    try { vttCues = parseSrtOrVtt(await readFile(subVtt, "utf8")); } catch {}
    const duration = await probeDuration(finalMp3, vttCues);
    const info = await stat(finalMp3);
    const chunks = splitSpeechChunks(text, lang === "zh" ? 40 : 95);
    const cues = mapChunksToTimeline(chunks, duration);
    manifest.tracks[lang][ch.id] = {
      src: `/audio/${id}.mp3`,
      bytes: info.size,
      duration,
      voice: VOICES[lang].voice,
      voiceLabel: VOICES[lang].label,
      vttCount: vttCues.length,
      cues
    };
    console.log(`  -> ${finalMp3} (${(info.size / 1024).toFixed(1)} KB, ${duration}s, ${cues.length} cues)`);
  }
}

await writeFile(resolve(outDir, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
await rm(tmpDir, { recursive: true, force: true });
console.log("Done! Wrote public/audio/manifest.json");
