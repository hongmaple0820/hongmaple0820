import { useMemo, useState } from "react";
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Code2,
  ExternalLink,
  Flame,
  GitBranch,
  GitCommitHorizontal,
  Star,
  Users
} from "lucide-react";
import { TELEMETRY } from "@/data/telemetry-types";
import { CONTENT, MOMENTS, POSTS } from "@/data/content-types";
import { useStudio } from "@/context/StudioContext";
import { SiteTelemetryHud } from "@/components/SiteTelemetryHud";

export function StatsPage() {
  const { lang } = useStudio();
  const zh = lang === "zh";

  const [hoveredDay, setHoveredDay] = useState<{ date: string; count: number } | null>(null);

  // Organize 364 days into 52 columns x 7 rows for the interactive heatmap
  const heatmapWeeks = useMemo(() => {
    const days = TELEMETRY.heatmap || [];
    const cols: Array<typeof days> = [];
    for (let i = 0; i < days.length; i += 7) {
      cols.push(days.slice(i, i + 7));
    }
    return cols;
  }, []);

  const totalBlogWords = useMemo(() => POSTS.reduce((acc, p) => acc + p.words, 0), []);
  const maxWeekly = useMemo(
    () => Math.max(1, ...TELEMETRY.weeklyTrend.map(w => w.count)),
    []
  );

  return (
    <section className="page-wrap" data-testid="stats-page">
      <div className="container">
        <div className="section-head">
          <div>
            <p className="section-kicker">OPEN SOURCE &amp; SITE TELEMETRY</p>
            <h1 className="section-title">{zh ? "开源生态与站点数据看板" : "Open Source & Site Telemetry"}</h1>
            <p className="section-sub">
              {zh
                ? `开源数据由 GitHub GraphQL 真实同步（更新于 ${TELEMETRY.generatedAt.slice(0, 10)}），站点访问采用零 Cookie 双源实时统计（Vercount + stats.hongmaple.top）。`
                : `Real GitHub GraphQL open-source metrics (synced ${TELEMETRY.generatedAt.slice(0, 10)}) paired with cookieless dual-source live telemetry.`}
            </p>
          </div>
          <a
            href={`https://github.com/${TELEMETRY.login}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary"
          >
            @{TELEMETRY.login}
            <ExternalLink size={14} />
          </a>
        </div>

        {/* 0. Cookieless Dual-Source Live Telemetry Panel (Vercount + First-Party Worker) */}
        <SiteTelemetryHud variant="panel" />

        {/* 1. Open Source KPI Row */}
        <div className="stats-kpi-grid" data-testid="stats-kpi-grid">
          <div className="stats-kpi-card">
            <span className="stats-kpi-label">
              <GitCommitHorizontal size={14} />
              {zh ? "近一年真实提交" : "Yearly Contributions"}
            </span>
            <strong className="stats-kpi-val">{TELEMETRY.overview.contributions.toLocaleString("en-US")}</strong>
            <span className="stats-kpi-sub">
              {zh ? `活跃 ${TELEMETRY.overview.activeDays} 天` : `${TELEMETRY.overview.activeDays} active days`}
            </span>
          </div>

          <div className="stats-kpi-card">
            <span className="stats-kpi-label">
              <Star size={14} />
              {zh ? "开源累计 Star" : "Total GitHub Stars"}
            </span>
            <strong className="stats-kpi-val" style={{ color: "var(--accent-ink)" }}>
              {TELEMETRY.overview.stars}
            </strong>
            <span className="stats-kpi-sub">
              {zh ? `${TELEMETRY.overview.forks} Forks · 零水分` : `${TELEMETRY.overview.forks} forks`}
            </span>
          </div>

          <div className="stats-kpi-card">
            <span className="stats-kpi-label">
              <GitBranch size={14} />
              {zh ? "原创公开仓库" : "Original Public Repos"}
            </span>
            <strong className="stats-kpi-val">{TELEMETRY.overview.publicRepos}</strong>
            <span className="stats-kpi-sub">
              {zh
                ? `最新发版 ${TELEMETRY.latestRelease.name} ${TELEMETRY.latestRelease.version}`
                : `Latest ${TELEMETRY.latestRelease.name} ${TELEMETRY.latestRelease.version}`}
            </span>
          </div>

          <div className="stats-kpi-card">
            <span className="stats-kpi-label">
              <Flame size={14} />
              {zh ? "最长连续提交" : "Longest Streak"}
            </span>
            <strong className="stats-kpi-val">{TELEMETRY.overview.longestStreak}</strong>
            <span className="stats-kpi-sub">
              {zh
                ? `天 · 当前连胜 ${TELEMETRY.overview.currentStreak} 天 · ${TELEMETRY.overview.followers} 关注者`
                : `days · current ${TELEMETRY.overview.currentStreak}d · ${TELEMETRY.overview.followers} followers`}
            </span>
          </div>
        </div>

        {/* 2. Interactive 52-Week Contribution Heatmap */}
        <div className="stats-panel" data-testid="stats-heatmap">
          <div className="stats-panel-head">
            <div>
              <h2 className="stats-panel-title">{zh ? "近 52 周贡献热力图" : "52-Week Contribution Heatmap"}</h2>
              <p className="stats-panel-sub">
                {hoveredDay
                  ? `${hoveredDay.date} · ${hoveredDay.count} ${zh ? "次贡献" : "contributions"}`
                  : zh
                    ? "悬停任意方格查看当日真实提交数"
                    : "Hover any cell to inspect daily commits"}
              </p>
            </div>
            <div className="heatmap-legend" aria-hidden="true">
              <span>{zh ? "少" : "Less"}</span>
              {[0, 1, 2, 3, 4].map(lvl => (
                <i key={lvl} className={`hm-cell lvl-${lvl}`} />
              ))}
              <span>{zh ? "多" : "More"}</span>
            </div>
          </div>

          <div className="heatmap-scroll">
            <div className="heatmap-grid" role="img" aria-label="52-week GitHub contribution heatmap">
              {heatmapWeeks.map((week, wi) => (
                <div key={wi} className="heatmap-col">
                  {week.map(day => (
                    <span
                      key={day.date}
                      className={`hm-cell lvl-${day.level}`}
                      title={`${day.date}: ${day.count}`}
                      onMouseEnter={() => setHoveredDay({ date: day.date, count: day.count })}
                      onMouseLeave={() => setHoveredDay(null)}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 3. Language Share + 16-Week Velocity */}
        <div className="stats-two-col">
          <div className="stats-panel" data-testid="stats-languages">
            <div className="stats-panel-head">
              <div>
                <h2 className="stats-panel-title">
                  <Code2 size={16} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                  {zh ? "代码语言分布" : "Language Distribution"}
                </h2>
                <p className="stats-panel-sub">{zh ? "按原创公开仓库字节数实时统计" : "By public repository byte share"}</p>
              </div>
            </div>

            <div className="lang-stacked-bar">
              {TELEMETRY.languages.map(l => (
                <span
                  key={l.name}
                  style={{ width: `${Math.max(2, l.pct)}%`, backgroundColor: l.color }}
                  title={`${l.name} ${l.pct}%`}
                />
              ))}
            </div>

            <div className="lang-list">
              {TELEMETRY.languages.map(l => (
                <div key={l.name} className="lang-row">
                  <span className="lang-name">
                    <i className="work-dot" style={{ background: l.color }} />
                    {l.name}
                  </span>
                  <span className="lang-bar-track">
                    <span className="lang-bar-fill" style={{ width: `${l.pct}%`, background: l.color }} />
                  </span>
                  <span className="lang-pct">{l.pct.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="stats-panel">
            <div className="stats-panel-head">
              <div>
                <h2 className="stats-panel-title">
                  <Activity size={16} style={{ verticalAlign: "-2px", marginRight: 6 }} />
                  {zh ? "近 16 周提交节奏" : "16-Week Commit Velocity"}
                </h2>
                <p className="stats-panel-sub">{zh ? "每周真实贡献柱状走势" : "Weekly commit volume"}</p>
              </div>
            </div>

            <div className="weekly-bars">
              {TELEMETRY.weeklyTrend.map((w, idx) => {
                const hPct = Math.max(6, Math.round((w.count / maxWeekly) * 100));
                return (
                  <div key={w.weekStart || idx} className="weekly-bar-col" title={`${w.weekStart}: ${w.count}`}>
                    <span className="weekly-bar-num">{w.count > 0 ? w.count : ""}</span>
                    <div className="weekly-bar-wrap">
                      <span
                        className={`weekly-bar-fill${idx === TELEMETRY.weeklyTrend.length - 1 ? " latest" : ""}`}
                        style={{ height: `${hPct}%` }}
                      />
                    </div>
                    <span className="weekly-bar-date">{w.weekStart.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 4. Top Repositories + Recent Push Stream */}
        <div className="stats-two-col">
          <div className="stats-panel" data-testid="stats-top-repos">
            <div className="stats-panel-head">
              <div>
                <h2 className="stats-panel-title">{zh ? "开源仓库排行" : "Top Repositories"}</h2>
                <p className="stats-panel-sub">{zh ? "按 Star 与活跃度排序" : "Ranked by stars and activity"}</p>
              </div>
            </div>

            <div className="repo-rank-list">
              {TELEMETRY.topRepos.map(repo => (
                <a
                  key={repo.name}
                  href={repo.url}
                  target="_blank"
                  rel="noreferrer"
                  className="repo-rank-row"
                >
                  <div style={{ minWidth: 0 }}>
                    <strong className="repo-rank-name">{repo.name}</strong>
                    {repo.description && <p className="repo-rank-desc">{repo.description}</p>}
                  </div>
                  <div className="repo-rank-meta">
                    {repo.language && (
                      <span className="chip" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                        <i className="work-dot" style={{ width: 7, height: 7, background: repo.languageColor }} />
                        {repo.language}
                      </span>
                    )}
                    <span className="repo-star-pill">★ {repo.stars}</span>
                  </div>
                </a>
              ))}
            </div>
          </div>

          <div className="stats-panel">
            <div className="stats-panel-head">
              <div>
                <h2 className="stats-panel-title">{zh ? "近期动态与写作统计" : "Recent Pushes & Writing"}</h2>
                <p className="stats-panel-sub">{zh ? "代码推送流水 + 本站内容产出" : "Latest repository pushes & local writing corpus"}</p>
              </div>
            </div>

            <div className="writing-summary-grid">
              <div className="writing-stat-box">
                <BookOpen size={14} color="var(--accent-ink)" />
                <strong>{POSTS.length}</strong>
                <span>{zh ? "工程长文" : "Posts"}</span>
              </div>
              <div className="writing-stat-box">
                <Activity size={14} color="var(--accent-ink)" />
                <strong>{MOMENTS.length}</strong>
                <span>{zh ? "随笔微记录" : "Moments"}</span>
              </div>
              <div className="writing-stat-box">
                <Code2 size={14} color="var(--accent-ink)" />
                <strong>{totalBlogWords.toLocaleString("en-US")}</strong>
                <span>{zh ? "累计字数" : "Total Words"}</span>
              </div>
              <div className="writing-stat-box">
                <Users size={14} color="var(--accent-ink)" />
                <strong>{CONTENT.categories.length}</strong>
                <span>{zh ? "专栏分类" : "Categories"}</span>
              </div>
            </div>

            <div className="push-stream">
              {TELEMETRY.recentPushes.map(push => (
                <a key={push.repo} href={push.url} target="_blank" rel="noreferrer" className="push-row">
                  <span className="push-name">{push.name}</span>
                  <span className="push-meta">
                    {push.language ? `${push.language} · ` : ""}
                    {push.pushedAt.slice(0, 10)}
                    <ArrowUpRight size={12} />
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
