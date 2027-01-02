// Unified AudioBus for HongMaple v8:
// Coordinates Native React NetEase Cloud Music Player + Preserved Neural Voice Guide
// with smooth 300ms fade ducking, mutual exclusion, synced LRC lyrics, and MediaSession API.

import {
  DEFAULT_PLAYLIST_ID,
  neteaseOuterStreamUrl,
  PUBLIC_METING_NODES,
  STUDIO_API_BASE
} from "@/data/api-config";
import { createVoiceGuide, type VoiceGuideHandle, type VoiceGuideState } from "@/engines/voice.mjs";
import { ALL_CHAPTER_ID } from "@/engines/briefing-data.mjs";

export interface MusicTrack {
  id: string;
  name: string;
  artist: string;
  album?: string;
  cover?: string;
  durationSec?: number;
  vip?: boolean;
  url: string;
  lrcUrl?: string;
}

export interface LrcLine {
  timeSec: number;
  text: string;
}

export type AudioSourceMode = "idle" | "music" | "voice";

export interface AudioBusSnapshot {
  activeSource: AudioSourceMode;
  playlistId: string;
  playlistName: string;
  tracks: MusicTrack[];
  searchResults: MusicTrack[];
  searching: boolean;
  loadingPlaylist: boolean;
  currentTrack: MusicTrack | null;
  currentIndex: number;
  playing: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  loopMode: "list" | "one";
  lyrics: LrcLine[];
  activeLyricIdx: number;
  sourceTier: "worker" | "meting" | "offline";
  notice: string;
  voiceState: VoiceGuideState;
}

export const CURATED_OFFLINE_FALLBACK_TRACKS: MusicTrack[] = [
  {
    id: "139774",
    name: "The Truth That You Leave",
    artist: "Pianoboy 高至豪",
    album: "The Truth That You Leave",
    vip: false,
    url: neteaseOuterStreamUrl("139774")
  },
  {
    id: "441491828",
    name: "水星记",
    artist: "郭顶",
    album: "飞行器的执行周期",
    vip: false,
    url: neteaseOuterStreamUrl("441491828")
  },
  {
    id: "1859245776",
    name: "孤勇者",
    artist: "陈奕迅",
    album: "英雄联盟：双城之战",
    vip: false,
    url: neteaseOuterStreamUrl("1859245776")
  },
  {
    id: "1407551413",
    name: "晚风钢琴曲",
    artist: "Instrumental Radio",
    album: "HongMaple Curated",
    vip: false,
    url: neteaseOuterStreamUrl("1407551413")
  }
];

export function extractPlaylistId(raw: string): string {
  const s = String(raw || "").trim();
  if (/^\d{4,16}$/.test(s)) return s;
  const m = s.match(/[?&]id=(\d{4,16})/i) || s.match(/playlist\/(\d{4,16})/i);
  return m ? m[1] : "";
}

export function parseLrc(raw: string): LrcLine[] {
  const lines: LrcLine[] = [];
  const re = /\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\]/g;
  for (const row of String(raw || "").split(/\r?\n/)) {
    const times: number[] = [];
    let m: RegExpExecArray | null;
    re.lastIndex = 0;
    while ((m = re.exec(row)) !== null) {
      const min = Number(m[1]);
      const sec = Number(m[2]);
      const ms = m[3] ? Number(m[3].padEnd(3, "0")) / 1000 : 0;
      times.push(min * 60 + sec + ms);
    }
    const text = row.replace(re, "").trim();
    if (!text) continue;
    for (const t of times) lines.push({ timeSec: t, text });
  }
  return lines.sort((a, b) => a.timeSec - b.timeSec);
}

export function activeLyricIndex(lines: LrcLine[], currentTimeSec: number): number {
  if (!lines.length) return -1;
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].timeSec <= currentTimeSec + 0.15) idx = i;
    else break;
  }
  return idx;
}

export function formatTimeSec(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export class StudioAudioBus {
  private audio: HTMLAudioElement | null = null;
  private voice: VoiceGuideHandle | null = null;
  private listeners = new Set<() => void>();
  private fadeTimer = 0;
  private resumeMusicAfterVoice = false;
  private getLang: () => "zh" | "en";
  private onProjectCue: (workId: string) => void;

  private state: AudioBusSnapshot;

  constructor(opts: { getLang: () => "zh" | "en"; onProjectCue?: (workId: string) => void }) {
    this.getLang = opts.getLang;
    this.onProjectCue = opts.onProjectCue || (() => {});

    const savedPid = this.readSavedPlaylistId() || DEFAULT_PLAYLIST_ID;
    const savedVol = this.readSavedVolume();

    this.state = {
      activeSource: "idle",
      playlistId: savedPid,
      playlistName: "HongMaple Radio",
      tracks: CURATED_OFFLINE_FALLBACK_TRACKS,
      searchResults: [],
      searching: false,
      loadingPlaylist: false,
      currentTrack: CURATED_OFFLINE_FALLBACK_TRACKS[0] || null,
      currentIndex: 0,
      playing: false,
      currentTime: 0,
      duration: 0,
      volume: savedVol,
      loopMode: "list",
      lyrics: [],
      activeLyricIdx: -1,
      sourceTier: "offline",
      notice: "",
      voiceState: {
        supported: true,
        status: "idle",
        chapterId: "",
        chapterLabel: "",
        index: -1,
        total: 0,
        text: "",
        rate: 1,
        voiceName: "",
        voiceLabel: "",
        activeMode: "none",
        cue: null,
        error: ""
      }
    };

    if (typeof window !== "undefined") {
      this.initAudioElement();
      this.initVoiceGuide();
    }
  }

  private readSavedPlaylistId(): string {
    try {
      return extractPlaylistId(window.localStorage.getItem("hm_playlist_id") || "");
    } catch {
      return "";
    }
  }

  private readSavedVolume(): number {
    try {
      const v = Number(window.localStorage.getItem("hm_volume"));
      return Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.72;
    } catch {
      return 0.72;
    }
  }

  private initAudioElement() {
    const audio = new Audio();
    audio.preload = "none";
    audio.volume = this.state.volume;

    audio.addEventListener("timeupdate", () => {
      const t = audio.currentTime || 0;
      const idx = activeLyricIndex(this.state.lyrics, t);
      this.state = {
        ...this.state,
        currentTime: t,
        duration: Number.isFinite(audio.duration) ? audio.duration : this.state.currentTrack?.durationSec || 0,
        activeLyricIdx: idx
      };
      this.emit();
    });

    audio.addEventListener("loadedmetadata", () => {
      this.state = {
        ...this.state,
        duration: Number.isFinite(audio.duration) ? audio.duration : this.state.currentTrack?.durationSec || 0
      };
      this.emit();
    });

    audio.addEventListener("play", () => {
      this.state = { ...this.state, playing: true, activeSource: "music", notice: "" };
      this.syncMediaSession();
      this.emit();
    });

    audio.addEventListener("pause", () => {
      const nextSource: AudioSourceMode =
        this.state.voiceState.status === "playing" ? "voice" : "idle";
      this.state = { ...this.state, playing: false, activeSource: nextSource };
      this.emit();
    });

    audio.addEventListener("ended", () => {
      if (this.state.loopMode === "one") {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } else {
        this.nextTrack(true);
      }
    });

    audio.addEventListener("error", () => {
      const zh = this.getLang() === "zh";
      this.state = {
        ...this.state,
        playing: false,
        notice: zh
          ? "该曲目可能受网易云版权/VIP限制，可尝试切歌或配置自建 Cloudflare Worker 节点。"
          : "Track may be restricted by NetEase copyright/VIP; try another track or configure the Edge Worker."
      };
      this.emit();
    });

    this.audio = audio;
  }

  private initVoiceGuide() {
    this.voice = createVoiceGuide({
      getLang: this.getLang,
      onCue: cue => {
        if (cue?.workId) this.onProjectCue(cue.workId);
      },
      onState: vs => {
        const prevStatus = this.state.voiceState.status;
        if (vs.status === "playing" && prevStatus !== "playing") {
          this.duckMusicForVoice();
        } else if (vs.status === "idle" && prevStatus !== "idle") {
          this.restoreMusicAfterVoice();
        }
        const activeSource: AudioSourceMode =
          vs.status === "playing" ? "voice" : this.state.playing ? "music" : "idle";
        this.state = { ...this.state, voiceState: vs, activeSource };
        this.emit();
      }
    });
    this.state = { ...this.state, voiceState: this.voice.getState() };
  }

  private duckMusicForVoice() {
    if (!this.audio || this.audio.paused) {
      this.resumeMusicAfterVoice = false;
      return;
    }
    this.resumeMusicAfterVoice = true;
    this.fadeAudioVolume(0, 280, () => {
      this.audio?.pause();
      if (this.audio) this.audio.volume = this.state.volume;
    });
  }

  private restoreMusicAfterVoice() {
    if (!this.resumeMusicAfterVoice || !this.audio) return;
    this.resumeMusicAfterVoice = false;
    this.audio.volume = 0;
    this.audio
      .play()
      .then(() => this.fadeAudioVolume(this.state.volume, 300))
      .catch(() => {
        if (this.audio) this.audio.volume = this.state.volume;
      });
  }

  private fadeAudioVolume(target: number, durationMs: number, onDone?: () => void) {
    if (!this.audio) {
      onDone?.();
      return;
    }
    window.clearInterval(this.fadeTimer);
    const startVol = this.audio.volume;
    const steps = 12;
    const stepMs = Math.max(16, Math.round(durationMs / steps));
    let n = 0;
    this.fadeTimer = window.setInterval(() => {
      n++;
      if (!this.audio) {
        window.clearInterval(this.fadeTimer);
        onDone?.();
        return;
      }
      const ratio = Math.min(1, n / steps);
      this.audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * ratio));
      if (n >= steps) {
        window.clearInterval(this.fadeTimer);
        onDone?.();
      }
    }, stepMs);
  }

  private syncMediaSession() {
    const t = this.state.currentTrack;
    if (!t || typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: t.name,
        artist: t.artist,
        album: t.album || this.state.playlistName,
        artwork: t.cover ? [{ src: t.cover, sizes: "240x240", type: "image/jpeg" }] : []
      });
      navigator.mediaSession.setActionHandler("play", () => this.togglePlay());
      navigator.mediaSession.setActionHandler("pause", () => this.togglePlay());
      navigator.mediaSession.setActionHandler("previoustrack", () => this.prevTrack(true));
      navigator.mediaSession.setActionHandler("nexttrack", () => this.nextTrack(true));
    } catch {
      // Ignore MediaSession errors in restricted environments
    }
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  getSnapshot(): AudioBusSnapshot {
    return this.state;
  }

  async loadPlaylist(rawInput?: string): Promise<boolean> {
    const id = extractPlaylistId(rawInput || this.state.playlistId || DEFAULT_PLAYLIST_ID);
    if (!id) {
      this.state = {
        ...this.state,
        notice: this.getLang() === "zh" ? "请输入有效的网易云歌单 ID 或链接" : "Enter a valid NetEase playlist ID or URL"
      };
      this.emit();
      return false;
    }

    this.state = { ...this.state, loadingPlaylist: true, notice: "" };
    this.emit();

    // Tier 1: Edge Worker
    try {
      const res = await fetch(`${STUDIO_API_BASE}/api/music/playlist?id=${encodeURIComponent(id)}`, {
        signal: AbortSignal.timeout(5500)
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.ok && Array.isArray(data.tracks) && data.tracks.length > 0) {
          this.applyLoadedPlaylist(id, data.name || `Playlist #${id}`, data.tracks, "worker");
          return true;
        }
      }
    } catch {
      // Fall through to Tier 2
    }

    // Tier 2: Public Meting nodes
    for (const node of PUBLIC_METING_NODES) {
      try {
        const res = await fetch(`${node}?server=netease&type=playlist&id=${encodeURIComponent(id)}`, {
          signal: AbortSignal.timeout(5500)
        });
        if (!res.ok) continue;
        const arr = await res.json();
        if (Array.isArray(arr) && arr.length > 0) {
          const tracks: MusicTrack[] = arr.slice(0, 60).map((it, idx) => ({
            id: String(it.url || "").match(/id=(\d+)/)?.[1] || `${id}-${idx}`,
            name: String(it.title || it.name || "Untitled"),
            artist: String(it.author || it.artist || "Unknown"),
            cover: String(it.pic || "").replace(/^http:\/\//i, "https://"),
            vip: false,
            url: String(it.url || "").replace(/^http:\/\//i, "https://"),
            lrcUrl: String(it.lrc || "").replace(/^http:\/\//i, "https://")
          }));
          this.applyLoadedPlaylist(id, `NetEase #${id}`, tracks, "meting");
          return true;
        }
      } catch {
        // Try next node
      }
    }

    // Tier 3: Clean curated standby tracks
    this.state = {
      ...this.state,
      loadingPlaylist: false,
      sourceTier: "offline",
      notice:
        this.getLang() === "zh"
          ? "远程歌单接口暂不可达，已保留精选备用曲目；部署 worker/ 后即可解锁稳定换单与全网搜歌。"
          : "Remote playlist endpoint unreachable; using curated standby tracks. Deploy worker/ to unlock full search."
    };
    this.emit();
    return false;
  }

  private applyLoadedPlaylist(
    id: string,
    name: string,
    tracks: MusicTrack[],
    tier: "worker" | "meting"
  ) {
    try {
      window.localStorage.setItem("hm_playlist_id", id);
    } catch {
      // Ignore
    }
    this.state = {
      ...this.state,
      playlistId: id,
      playlistName: name,
      tracks,
      currentTrack: tracks[0] || null,
      currentIndex: 0,
      loadingPlaylist: false,
      sourceTier: tier,
      notice: ""
    };
    this.emit();
  }

  async searchSongs(keyword: string): Promise<void> {
    const q = keyword.trim();
    if (!q) {
      this.state = { ...this.state, searchResults: [], searching: false, notice: "" };
      this.emit();
      return;
    }

    this.state = { ...this.state, searching: true, notice: "" };
    this.emit();

    try {
      const res = await fetch(
        `${STUDIO_API_BASE}/api/music/search?q=${encodeURIComponent(q)}&limit=12`,
        { signal: AbortSignal.timeout(5500) }
      );
      if (res.ok) {
        const data = await res.json();
        if (data?.ok && Array.isArray(data.tracks)) {
          this.state = {
            ...this.state,
            searchResults: data.tracks,
            searching: false,
            sourceTier: "worker",
            notice:
              data.tracks.length === 0
                ? this.getLang() === "zh"
                  ? "未找到相关曲目"
                  : "No matching tracks found"
                : ""
          };
          this.emit();
          return;
        }
      }
    } catch {
      // Fall back to local playlist match
    }

    const lower = q.toLowerCase();
    const localHits = this.state.tracks.filter(
      t =>
        t.name.toLowerCase().includes(lower) ||
        t.artist.toLowerCase().includes(lower) ||
        (t.album || "").toLowerCase().includes(lower)
    );
    this.state = {
      ...this.state,
      searchResults: localHits,
      searching: false,
      notice:
        this.getLang() === "zh"
          ? "Edge Worker 尚未连通，已自动切换为当前歌单内匹配。"
          : "Edge Worker offline; showing matches from current playlist."
    };
    this.emit();
  }

  async playTrack(track: MusicTrack, indexInList?: number): Promise<void> {
    if (!this.audio) return;

    // Mutual exclusion: pause voice guide when visitor explicitly starts music
    if (this.state.voiceState.status === "playing") {
      this.resumeMusicAfterVoice = false;
      this.voice?.pause();
    }

    const idx =
      typeof indexInList === "number"
        ? indexInList
        : this.state.tracks.findIndex(t => t.id === track.id);

    this.state = {
      ...this.state,
      currentTrack: track,
      currentIndex: idx >= 0 ? idx : this.state.currentIndex,
      currentTime: 0,
      lyrics: [],
      activeLyricIdx: -1,
      notice: ""
    };
    this.emit();

    let playableUrl = track.url;
    if (this.state.sourceTier === "worker" && /^\d{4,16}$/.test(track.id)) {
      try {
        const res = await fetch(`${STUDIO_API_BASE}/api/music/song?id=${encodeURIComponent(track.id)}`, {
          signal: AbortSignal.timeout(4000)
        });
        if (res.ok) {
          const info = await res.json();
          if (info?.url) playableUrl = info.url;
          if (info?.vip && !track.vip) {
            this.state = { ...this.state, currentTrack: { ...track, vip: true } };
          }
        }
      } catch {
        // Keep outer stream URL
      }
    }

    this.audio.src = playableUrl;
    this.audio.volume = this.state.volume;
    this.audio.play().catch(() => {});

    this.fetchLyricsForTrack(track);
  }

  private async fetchLyricsForTrack(track: MusicTrack) {
    try {
      if (this.state.sourceTier === "worker" && /^\d{4,16}$/.test(track.id)) {
        const res = await fetch(`${STUDIO_API_BASE}/api/music/lyric?id=${encodeURIComponent(track.id)}`, {
          signal: AbortSignal.timeout(4500)
        });
        if (res.ok) {
          const data = await res.json();
          if (this.state.currentTrack?.id === track.id && data?.lrc) {
            this.state = { ...this.state, lyrics: parseLrc(data.lrc), activeLyricIdx: -1 };
            this.emit();
            return;
          }
        }
      }
      if (track.lrcUrl) {
        const res = await fetch(track.lrcUrl, { signal: AbortSignal.timeout(4500) });
        if (res.ok) {
          const lrcText = await res.text();
          if (this.state.currentTrack?.id === track.id) {
            this.state = { ...this.state, lyrics: parseLrc(lrcText), activeLyricIdx: -1 };
            this.emit();
          }
        }
      }
    } catch {
      // Lyrics optional
    }
  }

  togglePlay() {
    if (!this.audio) return;
    if (this.state.playing) {
      this.audio.pause();
      return;
    }
    if (this.state.voiceState.status === "playing") {
      this.resumeMusicAfterVoice = false;
      this.voice?.pause();
    }
    if (!this.audio.src && this.state.currentTrack) {
      this.playTrack(this.state.currentTrack, this.state.currentIndex);
    } else {
      this.audio.volume = this.state.volume;
      this.audio.play().catch(() => {});
    }
  }

  nextTrack(autoPlay = true) {
    if (!this.state.tracks.length) return;
    const nextIdx = (this.state.currentIndex + 1) % this.state.tracks.length;
    const track = this.state.tracks[nextIdx];
    if (autoPlay) this.playTrack(track, nextIdx);
    else {
      this.state = { ...this.state, currentTrack: track, currentIndex: nextIdx };
      this.emit();
    }
  }

  prevTrack(autoPlay = true) {
    if (!this.state.tracks.length) return;
    const prevIdx = (this.state.currentIndex - 1 + this.state.tracks.length) % this.state.tracks.length;
    const track = this.state.tracks[prevIdx];
    if (autoPlay) this.playTrack(track, prevIdx);
    else {
      this.state = { ...this.state, currentTrack: track, currentIndex: prevIdx };
      this.emit();
    }
  }

  seek(sec: number) {
    if (!this.audio || !Number.isFinite(sec)) return;
    this.audio.currentTime = Math.max(0, Math.min(this.state.duration || sec, sec));
  }

  setVolume(vol: number) {
    const v = Math.max(0, Math.min(1, vol));
    if (this.audio) this.audio.volume = v;
    try {
      window.localStorage.setItem("hm_volume", String(v));
    } catch {
      // Ignore
    }
    this.state = { ...this.state, volume: v };
    this.emit();
  }

  toggleLoopMode() {
    this.state = { ...this.state, loopMode: this.state.loopMode === "list" ? "one" : "list" };
    this.emit();
  }

  playVoice(chapterId: string = ALL_CHAPTER_ID) {
    this.voice?.play(chapterId);
  }

  pauseVoice() {
    this.voice?.pause();
  }

  resumeVoice() {
    this.voice?.resume();
  }

  stopVoice() {
    this.voice?.stop();
  }

  nextVoice() {
    this.voice?.next();
  }

  prevVoice() {
    this.voice?.prev();
  }

  setVoiceRate(rate: number) {
    this.voice?.setRate(rate);
  }

  dispose() {
    window.clearInterval(this.fadeTimer);
    this.audio?.pause();
    this.voice?.stop();
  }
}
