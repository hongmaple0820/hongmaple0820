import { useState } from "react";
import { ArrowUpRight, LayoutGrid, Sparkles } from "lucide-react";
import { ALL_WORKS, ONLINE_WORKS, WORKS } from "@/data/works-data.mjs";
import { useStudio } from "@/context/StudioContext";
import { StarMapStage } from "@/components/StarMapStage";

type FilterKind = "all" | "flagship" | "online";

export function WorksPage() {
  const { lang, t, worksView, setWorksView, openWorkById } = useStudio();
  const [filter, setFilter] = useState<FilterKind>("all");
  const zh = lang === "zh";

  const list = filter === "flagship" ? WORKS : filter === "online" ? ONLINE_WORKS : ALL_WORKS;

  return (
    <section className="page-wrap">
      <div className="container">
        <div className="section-head">
          <div>
            <p className="section-kicker">{t.works.kicker}</p>
            <h1 className="section-title">{t.works.title}</h1>
            <p className="section-sub">{t.works.subtitle}</p>
          </div>

          <div className="segmented" role="tablist" aria-label="Works view mode">
            <button
              type="button"
              role="tab"
              aria-selected={worksView === "cards"}
              className={`seg-btn${worksView === "cards" ? " active" : ""}`}
              onClick={() => setWorksView("cards")}
              data-testid="works-view-cards"
            >
              <LayoutGrid size={14} />
              {t.works.viewCards}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={worksView === "starmap"}
              className={`seg-btn${worksView === "starmap" ? " active" : ""}`}
              onClick={() => setWorksView("starmap")}
              data-testid="works-view-starmap"
            >
              <Sparkles size={14} />
              {t.works.viewStarMap}
            </button>
          </div>
        </div>

        {worksView === "starmap" ? (
          <StarMapStage />
        ) : (
          <>
            <div className="works-toolbar">
              <div className="segmented" role="group" aria-label="Filter works">
                {(
                  [
                    ["all", t.works.filterAll],
                    ["flagship", t.works.filterFlagship],
                    ["online", t.works.filterOnline]
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`seg-btn${filter === id ? " active" : ""}`}
                    onClick={() => setFilter(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="works-grid" data-testid="works-card-grid">
              {list.map(work => {
                const isFlagship = WORKS.some(w => w.id === work.id);
                const hex = `#${work.accent.toString(16).padStart(6, "0")}`;
                return (
                  <article
                    key={work.id}
                    className="work-card"
                    onClick={() => openWorkById(work.id)}
                    style={{ cursor: "pointer" }}
                  >
                    <div className="work-card-top">
                      <span className="work-dot" style={{ background: hex, boxShadow: `0 0 10px ${hex}` }} />
                      <span className="work-ring-tag">
                        {isFlagship ? t.works.flagshipBadge : t.works.onlineBadge}
                      </span>
                    </div>
                    <h2 className="work-name">{work.name}</h2>
                    <p className="work-tagline">{zh ? work.taglineZh : work.tagline}</p>
                    <p className="work-summary">{zh ? work.summary : work.summaryEn}</p>
                    <div className="chip-list">
                      {(zh ? work.chips : work.chipsEn).slice(0, 3).map(chip => (
                        <span key={chip} className="chip">
                          {chip}
                        </span>
                      ))}
                    </div>
                    <div className="work-card-foot" onClick={e => e.stopPropagation()}>
                      <div className="work-links">
                        <a href={work.siteUrl} target="_blank" rel="noreferrer" className="inline-link">
                          {t.works.openSite}
                          <ArrowUpRight size={13} />
                        </a>
                        {work.githubUrl && (
                          <a href={work.githubUrl} target="_blank" rel="noreferrer" className="inline-link">
                            {t.works.openSource}
                          </a>
                        )}
                      </div>
                      <button type="button" className="inline-link" onClick={() => openWorkById(work.id)}>
                        {t.works.details} →
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
