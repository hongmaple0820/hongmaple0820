import { useEffect, useMemo, useState } from "react";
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
import { STUDIO_API_BASE } from "@/data/api-config";
import { useStudio } from "@/context/StudioContext";
import { SiteTelemetryHud } from "@/components/SiteTelemetryHud";

interface UmamiState {
  loading: boolean;
  configured: boolean;
  reachable: boolean;
  range: "7d" | "30d";
  pageviews: number;
  visitors: number;
  visits: number;
  avgDurationSec: number;
  series: Array<{ date: string; views: number; visitors: number }>;
  topPages: Array<{ path: string; views: number }>;
}

export function StatsPage() {
  const { lang, openPost } = useStudio();
  const zh = lang === "zh";

  const [range, setRange] = useState<"7d" | "30d">("30d");
  const [hoveredDay, setHoveredDay] = useState<{ date: string; count: number } | null>(null);
  const [umami, setUmami] = useState<UmamiState>({
    loading: true,
    configured: false,
    reachable: false,
    range: "30d",
    pageviews: 0,
    visitors: 0,
    visits: 0,
    avgDurationSec: 0,
    series: [],
    topPages: []
  });

  useEffect(() => {
    let cancelled = false;
    setUmami(prev => ({ ...prev, loading: true, range }));

    fetch(`${STUDIO_API_BASE}/api/stats/overview?range=${range}`, {
      signal: AbortSignal.timeout(4500)
    })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (cancelled) return;
        if (!data || !data.ok) {
          setUmami(prev => ({ ...prev, loading: false, reachable: false, configured: false }));
          return;
        }
        setUmami({
          loading: false,
          configured: Boolean(data.configured),
          reachable: true,
          range,
          pageviews: Number(data.pageviews || 0),
          visitors: Number(data.visitors || 0),
          visits: Number(data.visits || 0),
          avgDurationSec: Number(data.avgDurationSec || 0),
          series: Array.isArray(data.series) ? data.series : [],
          topPages: Array.isArray(data.topPages) ? data.topPages : []
        });
      })
      .catch(() => {
        if (!cancelled) {
          setUmami(prev => ({ ...prev, loading: false, reachable: false, configured: false }));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [range]);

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

  // Build SVG smooth area path for Umami pageviews if available
  const umamiChartPath = useMemo(() => {
    const pts = umami.series;
    if (pts.length < 2) return null;
    const W = 560;
    const H = 140;
    const padX = 12;
    const padY = 14;
    const maxV = Math.max(1, ...pts.map(p => p.views));
    const coords = pts.map((p, i) => ({
      x: padX + (i / (pts.length - 1)) * (W - padX * 2),
      y: H - padY - (p.views / maxV) * (H - padY * 2)
    }));
    const line = coords.map((c, i) => `${i === 0 ? "M" : "L"}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const area = `${line} L${coords[coords.length - 1].x.toFixed(1)},${(H - padY).toFixed(1)} L${coords[0].x.toFixed(1)},${(H - padY).toFixed(1)} Z`;
    return { W, H, line, area, maxV };
  }, [umami.series]);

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

        {/* 5. Umami Privacy-Friendly Site Traffic (Edge Proxied) */}
        <div className="stats-panel" data-testid="stats-umami-panel">
          <div className="stats-panel-head">
            <div>
              <h2 className="stats-panel-title">{zh ? "站点访问统计（Umami 边缘代理）" : "Site Traffic (Umami Edge Proxy)"}</h2>
              <p className="stats-panel-sub">
                {zh
                  ? "零 Cookie 隐私友好统计，密钥托管在 Cloudflare Worker (blog-api.hongmaple.top)"
                  : "Cookieless privacy analytics proxied via Cloudflare Worker (blog-api.hongmaple.top)"}
              </p>
            </div>
            <div className="segmented" role="group" aria-label="Umami range">
              {(["7d", "30d"] as const).map(r => (
                <button
                  key={r}
                  type="button"
                  className={`seg-btn${range === r ? " active" : ""}`}
                  onClick={() => setRange(r)}
                >
                  {r === "7d" ? (zh ? "近 7 天" : "7 Days") : zh ? "近 30 天" : "30 Days"}
                </button>
              ))}
            </div>
          </div>

          {umami.configured && umami.reachable ? (
            <>
              <div className="stats-kpi-grid" style={{ marginBottom: 18 }}>
                <div className="stats-kpi-card">
                  <span className="stats-kpi-label">{zh ? "浏览量 (PV)" : "Pageviews"}</span>
                  <strong className="stats-kpi-val">{umami.pageviews.toLocaleString("en-US")}</strong>
                </div>
                <div className="stats-kpi-card">
                  <span className="stats-kpi-label">{zh ? "独立访客 (UV)" : "Visitors"}</span>
                  <strong className="stats-kpi-val">{umami.visitors.toLocaleString("en-US")}</strong>
                </div>
                <div className="stats-kpi-card">
                  <span className="stats-kpi-label">{zh ? "访问会话" : "Visits"}</span>
                  <strong className="stats-kpi-val">{umami.visits.toLocaleString("en-US")}</strong>
                </div>
                <div className="stats-kpi-card">
                  <span className="stats-kpi-label">{zh ? "平均停留" : "Avg Duration"}</span>
                  <strong className="stats-kpi-val">{umami.avgDurationSec}s</strong>
                </div>
              </div>

              {umamiChartPath && (
                <div className="umami-chart-wrap">
                  <svg viewBox={`0 0 ${umamiChartPath.W} ${umamiChartPath.H}`} className="umami-svg">
                    <defs>
                      <linearGradient id="umamiAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.02" />
                      </linearGradient>
                    </defs>
                    <path d={umamiChartPath.area} fill="url(#umamiAreaGrad)" />
                    <path d={umamiChartPath.line} fill="none" stroke="var(--accent)" strokeWidth="2.2" />
                  </svg>
                </div>
              )}

              {umami.topPages.length > 0 && (
                <div className="push-stream" style={{ marginTop: 14 }}>
                  {umami.topPages.slice(0, 6).map(tp => (
                    <div key={tp.path} className="push-row">
                      <span className="push-name">{tp.path}</span>
                      <span className="push-meta">{tp.views} PV</span>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="giscus-setup-card" data-testid="umami-setup-card">
              <p className="giscus-setup-lead">
                {zh
                  ? "Umami 边缘代理代码已在 worker/src/index.mjs 准备完毕。部署 Worker 并配置两个 Secret 后，这里会自动渲染真实 PV/UV 趋势曲线与热门文章排行："
                  : "Umami edge proxy is ready in worker/src/index.mjs. Deploy the Worker and bind two secrets to activate live PV/UV curves:"}
              </p>
              <div className="chip-list" style={{ marginBottom: 14 }}>
                <span className="chip">cd worker &amp;&amp; npx wrangler deploy</span>
                <span className="chip">wrangler secret put UMAMI_API_KEY</span>
                <span className="chip">wrangler secret put UMAMI_WEBSITE_ID</span>
              </div>
              <div className="push-stream">
                {POSTS.map(p => (
                  <button key={p.slug} type="button" className="push-row" onClick={() => openPost(p.slug)}>
                    <span className="push-name">{p.title}</span>
                    <span className="push-meta">
                      {p.words} {zh ? "字" : "words"} · {p.date}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
