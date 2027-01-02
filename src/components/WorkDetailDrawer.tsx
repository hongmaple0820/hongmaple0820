import { useEffect } from "react";
import { ArrowLeft, ArrowRight, ExternalLink, Github, Globe, X } from "lucide-react";
import { ALL_WORKS, WORKS } from "@/data/works-data.mjs";
import { GLOBE_CITIES } from "@/engines/globe-world.mjs";
import { useStudio } from "@/context/StudioContext";

export function WorkDetailDrawer() {
  const { selectedWork, openWorkById, closeWork, lang, t, requestGlobeFocus } = useStudio();

  useEffect(() => {
    if (!selectedWork) return;
    const onKey = (e: KeyboardEvent) => {
      const idx = ALL_WORKS.findIndex(w => w.id === selectedWork.id);
      if (idx < 0) return;
      if (e.key === "ArrowLeft") {
        openWorkById(ALL_WORKS[(idx - 1 + ALL_WORKS.length) % ALL_WORKS.length].id);
      } else if (e.key === "ArrowRight") {
        openWorkById(ALL_WORKS[(idx + 1) % ALL_WORKS.length].id);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedWork, openWorkById]);

  if (!selectedWork) return null;

  const zh = lang === "zh";
  const isFlagship = WORKS.some(w => w.id === selectedWork.id);
  const globeCity = GLOBE_CITIES.find(c => c.workId === selectedWork.id);
  const idx = ALL_WORKS.findIndex(w => w.id === selectedWork.id);
  const prevWork = ALL_WORKS[(idx - 1 + ALL_WORKS.length) % ALL_WORKS.length];
  const nextWork = ALL_WORKS[(idx + 1) % ALL_WORKS.length];
  const hex = `#${selectedWork.accent.toString(16).padStart(6, "0")}`;

  return (
    <div
      className="backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={selectedWork.name}
      data-testid="work-drawer"
      onClick={closeWork}
    >
      <aside className="drawer-panel" onClick={e => e.stopPropagation()}>
        <div className="drawer-head">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <span className="work-dot" style={{ background: hex, boxShadow: `0 0 12px ${hex}` }} />
              <span className="work-ring-tag">
                {isFlagship ? t.works.flagshipBadge : t.works.onlineBadge}
              </span>
            </div>
            <h2 style={{ margin: 0, fontFamily: "var(--font-serif)", fontSize: 28 }}>
              {selectedWork.name}
            </h2>
            <p className="work-tagline" style={{ marginTop: 6 }}>
              {zh ? selectedWork.taglineZh : selectedWork.tagline}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={closeWork} aria-label="Close details">
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.78, color: "var(--ink-secondary)" }}>
          {zh ? selectedWork.summary : selectedWork.summaryEn}
        </p>

        <div className="chip-list" style={{ marginBottom: 0 }}>
          {(zh ? selectedWork.chips : selectedWork.chipsEn).map(chip => (
            <span key={chip} className="chip">
              {chip}
            </span>
          ))}
        </div>

        <div style={{ fontSize: 12.5, color: "var(--ink-muted)", fontFamily: "var(--font-mono)" }}>
          {zh ? selectedWork.tags : selectedWork.tagsEn}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <a href={selectedWork.siteUrl} target="_blank" rel="noreferrer" className="btn btn-primary">
            <ExternalLink size={14} />
            {t.works.openSite}
          </a>
          {selectedWork.githubUrl && (
            <a href={selectedWork.githubUrl} target="_blank" rel="noreferrer" className="btn btn-secondary">
              <Github size={14} />
              {t.works.openSource}
            </a>
          )}
          {globeCity && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                closeWork();
                requestGlobeFocus({
                  lat: globeCity.lat,
                  lon: globeCity.lon,
                  zoom: 4.4,
                  workId: selectedWork.id
                });
              }}
            >
              <Globe size={14} />
              {t.works.locateGlobe}
            </button>
          )}
        </div>

        <div className="drawer-nav">
          <button type="button" className="btn btn-ghost" onClick={() => openWorkById(prevWork.id)}>
            <ArrowLeft size={14} />
            {prevWork.name.split(" · ")[0]}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => openWorkById(nextWork.id)}>
            {nextWork.name.split(" · ")[0]}
            <ArrowRight size={14} />
          </button>
        </div>
      </aside>
    </div>
  );
}
