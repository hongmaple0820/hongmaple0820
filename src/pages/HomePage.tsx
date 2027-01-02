import { ArrowRight, ArrowUpRight, BookOpen, Calendar, Clock, Feather, Globe, Layers } from "lucide-react";
import { WORKS } from "@/data/works-data.mjs";
import { MOMENTS, POSTS } from "@/data/content-types";
import { NOW_LAB } from "@/data/now-data";
import { useStudio } from "@/context/StudioContext";
import { GlobeStage } from "@/components/GlobeStage";

export function HomePage() {
  const { lang, t, navigate, openPost, setGlobeFullscreen, openWorkById } = useStudio();
  const zh = lang === "zh";
  const featured = WORKS.slice(0, 4);
  const latestPosts = POSTS.slice(0, 3);
  const latestMoments = MOMENTS.slice(0, 2);

  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <p className="hero-kicker">{t.hero.kicker}</p>
            <h1 className="hero-title">
              {t.hero.titleLine1}
              <br />
              <em>{t.hero.titleLine2}</em>
            </h1>
            <p className="hero-desc">{t.hero.desc}</p>

            <div className="hero-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => navigate("/works")}
              >
                <Layers size={15} />
                {t.hero.ctaWorks}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setGlobeFullscreen(true)}
              >
                <Globe size={15} />
                {t.hero.ctaGlobe}
              </button>
              <a
                href="https://scale-os.hongmaple.top/"
                target="_blank"
                rel="noreferrer"
                className="btn btn-ghost"
              >
                {t.hero.ctaCommunity}
                <ArrowUpRight size={14} />
              </a>
            </div>

            <div className="hero-metrics">
              <div className="metric-item">
                <span className="metric-val">{NOW_LAB.metrics.contributions}</span>
                <span className="metric-label">{t.hero.metrics.contributions}</span>
              </div>
              <div className="metric-item">
                <span className="metric-val">{NOW_LAB.metrics.stars}</span>
                <span className="metric-label">{t.hero.metrics.stars}</span>
              </div>
              <div className="metric-item">
                <span className="metric-val">{NOW_LAB.metrics.works}</span>
                <span className="metric-label">{t.hero.metrics.works}</span>
              </div>
              <div className="metric-item">
                <span className="metric-val">{POSTS.length}</span>
                <span className="metric-label">{zh ? "工程文章" : "Blog Posts"}</span>
              </div>
            </div>
          </div>

          <GlobeStage />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="section-kicker">{t.homeSections.writingKicker}</p>
              <h2 className="section-title">{t.homeSections.writingTitle}</h2>
              <p className="section-sub">{t.homeSections.writingSub}</p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-secondary" onClick={() => navigate("/blog")}>
                <BookOpen size={14} />
                {zh ? `全部博客 (${POSTS.length})` : `All Posts (${POSTS.length})`}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => navigate("/moments")}>
                <Feather size={14} />
                {zh ? `随笔流 (${MOMENTS.length})` : `Moments (${MOMENTS.length})`}
              </button>
            </div>
          </div>

          <div className="works-grid">
            {latestPosts.map(post => (
              <article
                key={post.slug}
                className="work-card"
                onClick={() => openPost(post.slug)}
                style={{ cursor: "pointer" }}
              >
                <div className="work-card-top">
                  <span className="work-ring-tag">{post.category}</span>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, color: "var(--ink-muted)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Calendar size={11} />
                    {post.date}
                  </span>
                </div>
                <h3 className="work-name" style={{ fontFamily: "var(--font-serif)", fontSize: 19 }}>
                  {zh ? post.title : (post.titleEn || post.title)}
                </h3>
                <p className="work-summary">{zh ? post.summary : (post.summaryEn || post.summary)}</p>
                <div className="work-card-foot">
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: 11.5, color: "var(--ink-muted)", display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Clock size={11} />
                    {zh ? `${post.readingMinutes} 分钟阅读` : `${post.readingMinutes} min`}
                  </span>
                  <span className="inline-link">{zh ? "阅读全文" : "Read"} →</span>
                </div>
              </article>
            ))}
          </div>

          {latestMoments.length > 0 && (
            <div className="works-grid-2" style={{ marginTop: 18 }}>
              {latestMoments.map(m => (
                <div
                  key={m.id}
                  className="work-card"
                  style={{ padding: "16px 20px", cursor: "pointer" }}
                  onClick={() => navigate("/moments")}
                >
                  <div className="work-card-top" style={{ marginBottom: 6 }}>
                    <span className="moment-date" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <Feather size={12} />
                      {m.date}
                    </span>
                    <div className="chip-list" style={{ marginBottom: 0 }}>
                      {m.tags.slice(0, 2).map(tg => (
                        <span key={tg} className="chip">
                          #{tg}
                        </span>
                      ))}
                    </div>
                  </div>
                  <p className="work-summary" style={{ marginBottom: 0 }}>
                    {m.plainText.slice(0, 120)}
                    {m.plainText.length > 120 ? "…" : ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="section-kicker">{t.homeSections.featuredKicker}</p>
              <h2 className="section-title">{t.homeSections.featuredTitle}</h2>
            </div>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate("/works", { worksView: "starmap" })}
            >
              {t.homeSections.featuredMore}
              <ArrowRight size={14} />
            </button>
          </div>

          <div className="works-grid-2">
            {featured.map(work => {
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
                    <span className="work-ring-tag">{t.works.flagshipBadge}</span>
                  </div>
                  <h3 className="work-name">{work.name}</h3>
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
        </div>
      </section>
    </>
  );
}
