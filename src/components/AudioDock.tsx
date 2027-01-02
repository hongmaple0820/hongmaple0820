import { useEffect, useState } from "react";
import {
  ChevronDown,
  Disc3,
  ExternalLink,
  ListMusic,
  Mic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Search,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  VolumeX
} from "lucide-react";
import { ALL_CHAPTER_ID, BRIEFING_CHAPTERS } from "@/engines/briefing-data.mjs";
import { formatTimeSec, type MusicTrack } from "@/engines/audio-bus";
import { neteaseSongPageUrl } from "@/data/api-config";
import { useStudio } from "@/context/StudioContext";

export function AudioDock() {
  const {
    lang,
    audioBus,
    audioState,
    audioDockOpen,
    setAudioDockOpen,
    audioDockTab,
    setAudioDockTab,
    openWorkById
  } = useStudio();

  const zh = lang === "zh";
  const [searchInput, setSearchInput] = useState("");
  const [playlistInput, setPlaylistInput] = useState(audioState.playlistId);
  const [showPlaylistPicker, setShowPlaylistPicker] = useState(false);
  const [playlistLoadedOnce, setPlaylistLoadedOnce] = useState(false);

  // Lazy-load remote playlist only when the visitor opens the dock (zero initial page load cost)
  useEffect(() => {
    if (audioDockOpen && audioDockTab === "music" && !playlistLoadedOnce) {
      setPlaylistLoadedOnce(true);
      audioBus.loadPlaylist(audioState.playlistId);
    }
  }, [audioDockOpen, audioDockTab, playlistLoadedOnce, audioBus, audioState.playlistId]);

  const vs = audioState.voiceState;
  const isVoiceActive = vs.status === "playing" || vs.status === "paused";
  const activeTrack = audioState.currentTrack;

  const displayList: MusicTrack[] = searchInput.trim() ? audioState.searchResults : audioState.tracks;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    audioBus.searchSongs(searchInput);
  };

  const handlePlaylistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await audioBus.loadPlaylist(playlistInput);
    if (ok) setShowPlaylistPicker(false);
  };

  const capsuleTitle =
    audioState.activeSource === "voice"
      ? `${zh ? "导览" : "Voice"} · ${vs.chapterLabel || (zh ? "播报中" : "On Air")}`
      : activeTrack
        ? `${activeTrack.name} · ${activeTrack.artist}`
        : zh
          ? "电台待机"
          : "Radio Standby";

  return (
    <div className="audio-dock-root" data-testid="audio-dock">
      {audioDockOpen && (
        <aside
          className="audio-panel"
          role="region"
          aria-label={zh ? "统一音频总线与点歌台" : "Unified Audio Dock"}
          data-testid="audio-dock-panel"
        >
          <div className="audio-panel-head">
            <div className="audio-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={audioDockTab === "music"}
                className={`audio-tab${audioDockTab === "music" ? " active" : ""}`}
                onClick={() => setAudioDockTab("music")}
                data-testid="audio-tab-music"
              >
                <Disc3 size={13} />
                {zh ? "网易云电台" : "NetEase Radio"}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={audioDockTab === "voice"}
                className={`audio-tab${audioDockTab === "voice" ? " active" : ""}`}
                onClick={() => setAudioDockTab("voice")}
                data-testid="audio-tab-voice"
              >
                <Mic size={13} />
                {zh ? "神经语音导览" : "Voice Guide"}
              </button>
            </div>
            <button
              type="button"
              className="icon-btn"
              style={{ height: 28, minWidth: 28, padding: "0 6px" }}
              onClick={() => setAudioDockOpen(false)}
              aria-label={zh ? "收起播放器" : "Collapse audio dock"}
            >
              <ChevronDown size={15} />
            </button>
          </div>

          {audioDockTab === "music" ? (
            <div className="audio-body" data-testid="audio-music-view">
              {/* Now Playing Card */}
              <div className="now-playing-card">
                <div className="np-top">
                  <div className="np-meta">
                    <div className="np-title-row">
                      <strong className="np-title">{activeTrack?.name || "HongMaple Radio"}</strong>
                      {activeTrack?.vip && <span className="vip-badge">VIP 30s</span>}
                    </div>
                    <span className="np-artist">
                      {activeTrack?.artist || (zh ? "默认静音待机 · 主动点播" : "Muted standby · click play")}
                    </span>
                  </div>
                  {activeTrack && /^\d+$/.test(activeTrack.id) && (
                    <a
                      href={neteaseSongPageUrl(activeTrack.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-link"
                      title={zh ? "在网易云打开" : "Open in NetEase"}
                    >
                      <ExternalLink size={13} />
                    </a>
                  )}
                </div>

                {/* Live Synced Lyric Line */}
                {audioState.lyrics.length > 0 && (
                  <p className="np-lyric" data-testid="audio-lyric-line">
                    {audioState.activeLyricIdx >= 0
                      ? audioState.lyrics[audioState.activeLyricIdx].text
                      : audioState.lyrics[0]?.text}
                  </p>
                )}

                {/* Progress Bar */}
                <div className="np-progress-row">
                  <span className="np-time">{formatTimeSec(audioState.currentTime)}</span>
                  <input
                    type="range"
                    className="np-slider"
                    min={0}
                    max={Math.max(1, audioState.duration || 100)}
                    value={Math.min(audioState.currentTime, Math.max(1, audioState.duration || 100))}
                    onChange={e => audioBus.seek(Number(e.target.value))}
                    aria-label={zh ? "播放进度" : "Playback progress"}
                  />
                  <span className="np-time">{formatTimeSec(audioState.duration)}</span>
                </div>

                {/* Transport + Volume */}
                <div className="np-controls">
                  <div className="np-transport">
                    <button type="button" className="icon-btn" onClick={() => audioBus.prevTrack(true)} aria-label="Previous">
                      <SkipBack size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ padding: "7px 14px" }}
                      onClick={() => audioBus.togglePlay()}
                      aria-label={audioState.playing ? "Pause" : "Play"}
                      data-testid="music-play-btn"
                    >
                      {audioState.playing ? <Pause size={14} /> : <Play size={14} />}
                    </button>
                    <button type="button" className="icon-btn" onClick={() => audioBus.nextTrack(true)} aria-label="Next">
                      <SkipForward size={14} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => audioBus.toggleLoopMode()}
                      aria-label="Loop mode"
                      title={audioState.loopMode === "one" ? (zh ? "单曲循环" : "Repeat one") : (zh ? "列表循环" : "Repeat list")}
                    >
                      {audioState.loopMode === "one" ? <Repeat1 size={14} /> : <Repeat size={14} />}
                    </button>
                  </div>

                  <div className="np-volume">
                    <button
                      type="button"
                      className="inline-link"
                      onClick={() => audioBus.setVolume(audioState.volume > 0 ? 0 : 0.72)}
                      aria-label="Mute toggle"
                    >
                      {audioState.volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    </button>
                    <input
                      type="range"
                      className="np-vol-slider"
                      min={0}
                      max={1}
                      step={0.02}
                      value={audioState.volume}
                      onChange={e => audioBus.setVolume(Number(e.target.value))}
                      aria-label={zh ? "音量" : "Volume"}
                    />
                  </div>
                </div>
              </div>

              {/* Search & Switch Playlist ID */}
              <form className="audio-search-row" onSubmit={handleSearchSubmit}>
                <Search size={13} color="var(--ink-muted)" aria-hidden="true" />
                <input
                  type="search"
                  className="audio-search-input"
                  value={searchInput}
                  onChange={e => {
                    setSearchInput(e.target.value);
                    if (!e.target.value.trim()) audioBus.searchSongs("");
                  }}
                  placeholder={zh ? "全网搜歌名 / 歌手（回车）" : "Search NetEase songs (Enter)"}
                  data-testid="music-search-input"
                />
                <button
                  type="button"
                  className="icon-btn"
                  style={{ height: 26, padding: "0 8px", fontSize: 11 }}
                  onClick={() => setShowPlaylistPicker(prev => !prev)}
                  title={zh ? "切换网易云歌单 ID" : "Switch playlist ID"}
                  data-testid="music-playlist-toggle"
                >
                  <ListMusic size={12} />
                  {zh ? "换单" : "ID"}
                </button>
              </form>

              {showPlaylistPicker && (
                <form className="audio-playlist-form" onSubmit={handlePlaylistSubmit} data-testid="music-playlist-form">
                  <input
                    type="text"
                    className="audio-search-input"
                    value={playlistInput}
                    onChange={e => setPlaylistInput(e.target.value)}
                    placeholder={zh ? "粘贴网易云歌单 ID 或链接" : "Paste NetEase playlist ID or URL"}
                  />
                  <button type="submit" className="btn btn-primary" style={{ padding: "5px 11px", fontSize: 12 }}>
                    {audioState.loadingPlaylist ? "…" : zh ? "载入" : "Load"}
                  </button>
                </form>
              )}

              {audioState.notice && <p className="audio-notice">{audioState.notice}</p>}

              {/* Track List */}
              <div className="audio-track-list" role="list">
                {audioState.searching ? (
                  <div className="audio-empty">{zh ? "正在检索曲目…" : "Searching tracks..."}</div>
                ) : displayList.length === 0 ? (
                  <div className="audio-empty">{zh ? "暂无曲目" : "No tracks"}</div>
                ) : (
                  displayList.map((tr, i) => {
                    const isCurrent = activeTrack?.id === tr.id;
                    return (
                      <button
                        key={`${tr.id}-${i}`}
                        type="button"
                        className={`audio-track-item${isCurrent ? " active" : ""}`}
                        onClick={() => audioBus.playTrack(tr, searchInput.trim() ? undefined : i)}
                      >
                        <span className="track-left">
                          <span className="track-idx">{isCurrent && audioState.playing ? "▶" : i + 1}</span>
                          <span className="track-name">{tr.name}</span>
                          {tr.vip && <span className="vip-badge">VIP</span>}
                        </span>
                        <span className="track-artist">{tr.artist}</span>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="audio-foot-meta">
                <span>
                  {zh ? "歌单" : "List"} #{audioState.playlistId} · {audioState.sourceTier.toUpperCase()}
                </span>
                <span>{zh ? "语音播报时自动淡出" : "Auto-ducks for voice"}</span>
              </div>
            </div>
          ) : (
            <div className="audio-body" data-testid="audio-voice-view">
              <div className="voice-status-card">
                <div className="np-top">
                  <div>
                    <p className="section-kicker" style={{ marginBottom: 4 }}>
                      NEURAL STUDIO VOICE · AUDIOBUS
                    </p>
                    <strong style={{ fontSize: 14 }}>
                      {isVoiceActive
                        ? vs.chapterLabel || (zh ? "神经语音导览" : "Voice Guide")
                        : zh
                          ? "听鸿枫讲一讲（2026 — 2027）"
                          : "Listen to HongMaple (2026 — 2027)"}
                    </strong>
                  </div>
                  <span className="chip">{vs.status.toUpperCase()}</span>
                </div>

                <p className="voice-subtitle">
                  {vs.text ||
                    (zh
                      ? "复用自托管神经网络电台人声 MP3。点击任意章节即可播报，若背景音乐正在播放会自动平滑淡出并在播完恢复。"
                      : "Self-hosted neural studio MP3 narration. Music automatically ducks and resumes when voice starts and ends.")}
                </p>

                {vs.cue?.workId && (
                  <button
                    type="button"
                    className="narrative-chip"
                    style={{ marginBottom: 10 }}
                    onClick={() => openWorkById(vs.cue!.workId)}
                  >
                    <span>
                      {zh ? "正在讲到：" : "Featuring: "}
                      {vs.cue.label} →
                    </span>
                  </button>
                )}

                <div className="voice-controls-row">
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ padding: "7px 13px", fontSize: 12.5 }}
                    onClick={() => {
                      if (vs.status === "playing") audioBus.pauseVoice();
                      else if (vs.status === "paused") audioBus.resumeVoice();
                      else audioBus.playVoice(ALL_CHAPTER_ID);
                    }}
                    data-testid="voice-play-all-btn"
                  >
                    {vs.status === "playing" ? <Pause size={13} /> : <Play size={13} />}
                    {vs.status === "playing"
                      ? zh
                        ? "暂停"
                        : "Pause"
                      : vs.status === "paused"
                        ? zh
                          ? "继续"
                          : "Resume"
                        : zh
                          ? "连播全部"
                          : "Play All"}
                  </button>

                  {isVoiceActive && (
                    <>
                      <button type="button" className="icon-btn" onClick={() => audioBus.prevVoice()} aria-label="Previous segment">
                        <SkipBack size={13} />
                      </button>
                      <button type="button" className="icon-btn" onClick={() => audioBus.nextVoice()} aria-label="Next segment">
                        <SkipForward size={13} />
                      </button>
                      <button type="button" className="icon-btn" onClick={() => audioBus.stopVoice()} aria-label="Stop voice">
                        <Square size={12} />
                      </button>
                    </>
                  )}

                  <div className="voice-rates">
                    {[0.9, 1.0, 1.15].map(r => (
                      <button
                        key={r}
                        type="button"
                        className={`rate-chip${Math.abs(vs.rate - r) < 0.02 ? " active" : ""}`}
                        onClick={() => audioBus.setVoiceRate(r)}
                      >
                        {r}×
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="voice-chapters">
                {BRIEFING_CHAPTERS.map(ch => {
                  const active = vs.chapterId === ch.id && isVoiceActive;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      className={`voice-chapter-btn${active ? " active" : ""}`}
                      onClick={() => audioBus.playVoice(ch.id)}
                    >
                      <span className="voice-ch-no">{ch.no}</span>
                      <span className="voice-ch-info">
                        <strong>{zh ? ch.label : ch.labelEn}</strong>
                        <span>{zh ? ch.sub : ch.subEn}</span>
                      </span>
                      <Play size={13} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </aside>
      )}

      {/* Floating Compact Capsule */}
      <div className="audio-capsule" data-testid="audio-capsule">
        <button
          type="button"
          className="capsule-play-btn"
          onClick={() => {
            if (audioState.activeSource === "voice") {
              if (vs.status === "playing") audioBus.pauseVoice();
              else audioBus.resumeVoice();
            } else {
              audioBus.togglePlay();
            }
          }}
          aria-label={audioState.playing || vs.status === "playing" ? "Pause audio" : "Play audio"}
        >
          {audioState.playing || vs.status === "playing" ? <Pause size={13} /> : <Play size={13} />}
        </button>

        <button
          type="button"
          className="capsule-main-btn"
          onClick={() => setAudioDockOpen(prev => !prev)}
          aria-expanded={audioDockOpen}
          data-testid="audio-capsule-toggle"
        >
          <span
            className={`capsule-eq${audioState.playing || vs.status === "playing" ? " live" : ""}`}
            aria-hidden="true"
          >
            <i />
            <i />
            <i />
          </span>
          <span className="capsule-label">{capsuleTitle}</span>
        </button>

        <button
          type="button"
          className="capsule-voice-shortcut"
          onClick={() => {
            setAudioDockTab("voice");
            setAudioDockOpen(true);
          }}
          title={zh ? "打开神经语音导览" : "Open Neural Voice Guide"}
          aria-label={zh ? "打开神经语音导览" : "Open Neural Voice Guide"}
        >
          <Mic size={13} />
        </button>
      </div>
    </div>
  );
}
