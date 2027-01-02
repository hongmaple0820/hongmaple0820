import { Activity, Eye, Radio, Users } from "lucide-react";
import { useStudio } from "@/context/StudioContext";
import { useTelemetry } from "@/context/TelemetryContext";
import { formatOnlineDisplay, formatTodayUvDisplay } from "@/engines/dual-telemetry.mjs";

interface SiteTelemetryHudProps {
  variant?: "compact" | "panel";
}

export function SiteTelemetryHud({ variant = "compact" }: SiteTelemetryHudProps) {
  const { lang, navigate } = useStudio();
  const { vercountState, sitePv, siteUv, workerState, workerSnapshot, accessMode } = useTelemetry();
  const zh = lang === "zh";

  const onlineLive =
    workerState === "ready" &&
    workerSnapshot !== null &&
    ((workerSnapshot.online !== null && workerSnapshot.online > 0) || workerSnapshot.onlineCapped);

  const onlineDisplay =
    workerState === "ready" && workerSnapshot
      ? formatOnlineDisplay(workerSnapshot.online, workerSnapshot.onlineCapped)
      : "—";

  const todayDisplay =
    workerState === "ready" && workerSnapshot
      ? formatTodayUvDisplay(workerSnapshot.todayUv)
      : "—";

  const pvDisplay = vercountState === "ready" ? sitePv : "—";
  const uvDisplay = vercountState === "ready" ? siteUv : "—";

  const vercountTitle =
    vercountState === "mirror"
      ? zh
        ? "镜像预览域已隔离，仅在主域 blog.hongmaple.top 统计全站 PV/UV"
        : "Mirror host isolated; Site PV/UV counts only on blog.hongmaple.top"
      : vercountState === "offline"
        ? zh
          ? "Vercount 公共计数当前不可达或处于只读预览环境"
          : "Vercount unavailable or read-only preview"
        : undefined;

  const workerTitle =
    workerState === "offline"
      ? zh
        ? "第一方统计 Worker (stats.hongmaple.top) 当前不可达"
        : "First-party telemetry Worker unavailable"
      : undefined;

  if (variant === "panel") {
    return (
      <div
        className="stats-panel telemetry-hud-panel"
        data-testid="site-telemetry-panel"
        data-state={workerState}
        data-online={onlineLive ? "live" : "idle"}
        data-vercount={vercountState}
      >
        <div className="stats-panel-head">
          <div>
            <h2 className="stats-panel-title">
              <Radio size={16} style={{ verticalAlign: "-2px", marginRight: 6, color: "var(--accent-ink)" }} />
              {zh ? "实时访问统计（零 Cookie 双源 HUD）" : "Live Site Telemetry (Cookieless Dual-Source)"}
            </h2>
            <p className="stats-panel-sub">
              {zh
                ? "PV / UV 由 Vercount 异步主备计量，在线人数与今日访客由第一方 Worker (stats.hongmaple.top?site=blog) 读写分离提供；不可达时独立降级为 —。"
                : "Site PV/UV via Vercount dual endpoints; Online & Today UV via first-party Worker (stats.hongmaple.top?site=blog) with independent — fallbacks."}
            </p>
          </div>
          <div className="telemetry-badges">
            <span className={`telemetry-live-pill${onlineLive ? " live" : ""}`}>
              <i className="telemetry-dot" aria-hidden="true" />
              {onlineLive ? "LIVE" : "IDLE"}
            </span>
            <span className="chip">
              {accessMode === "read-write"
                ? zh
                  ? "公网计量"
                  : "Read-Write"
                : zh
                  ? "只读防污染"
                  : "Read-Only Guard"}
            </span>
          </div>
        </div>

        <div className="stats-kpi-grid telemetry-kpi-grid">
          <div className="stats-kpi-card telemetry-cell-vercount" title={vercountTitle}>
            <span className="stats-kpi-label">
              <Eye size={14} />
              {zh ? "全站浏览量 (PV)" : "Total Pageviews"}
            </span>
            <strong className="stats-kpi-val telemetry-num" data-testid="hud-panel-pv">
              {pvDisplay}
            </strong>
            <span className="stats-kpi-sub">
              {vercountState === "mirror"
                ? zh
                  ? "镜像域不混桶"
                  : "Mirror isolated"
                : "Vercount"}
            </span>
          </div>

          <div className="stats-kpi-card telemetry-cell-vercount" title={vercountTitle}>
            <span className="stats-kpi-label">
              <Users size={14} />
              {zh ? "全站访客数 (UV)" : "Total Visitors"}
            </span>
            <strong className="stats-kpi-val telemetry-num" data-testid="hud-panel-uv">
              {uvDisplay}
            </strong>
            <span className="stats-kpi-sub">
              {zh ? "零 Cookie · 异步无阻塞" : "Cookieless · Async"}
            </span>
          </div>

          <div className="stats-kpi-card telemetry-cell-worker" title={workerTitle}>
            <span className="stats-kpi-label">
              <i className={`telemetry-dot${onlineLive ? " live" : ""}`} aria-hidden="true" />
              {zh ? "当前在线人数" : "Online Now"}
            </span>
            <strong
              className="stats-kpi-val telemetry-num"
              style={{ color: onlineLive ? "var(--accent-ink)" : undefined }}
              data-testid="hud-panel-online"
            >
              {onlineDisplay}
            </strong>
            <span className="stats-kpi-sub">
              {zh ? "5 分钟活跃心跳 · 封顶 1000+" : "5-min heartbeat · 1000+ cap"}
            </span>
          </div>

          <div className="stats-kpi-card telemetry-cell-worker" title={workerTitle}>
            <span className="stats-kpi-label">
              <Activity size={14} />
              {zh ? "今日独立访客" : "Today Visitors"}
            </span>
            <strong className="stats-kpi-val telemetry-num" data-testid="hud-panel-today">
              {todayDisplay}
            </strong>
            <span className="stats-kpi-sub">
              {zh ? "UTC+8 日切 · 4 道防污染闸" : "UTC+8 daily · 4-gate guard"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="footer-telemetry-bar"
      role="group"
      aria-label={zh ? "全站实时访问统计" : "Live site telemetry"}
      data-testid="site-telemetry-hud"
      data-state={workerState}
      data-online={onlineLive ? "live" : "idle"}
      data-vercount={vercountState}
    >
      <button
        type="button"
        className="footer-telemetry-btn"
        onClick={() => navigate("/stats")}
        title={zh ? "查看完整开源与站点数据看板" : "Open full telemetry dashboard"}
      >
        <span className="telemetry-live-tag">
          <i className={`telemetry-dot${onlineLive ? " live" : ""}`} aria-hidden="true" />
          <span>{onlineLive ? "LIVE" : "IDLE"}</span>
        </span>
        <span className="telemetry-sep" aria-hidden="true">·</span>
        <span className="telemetry-metric telemetry-cell-vercount" title={vercountTitle}>
          <span>{zh ? "总浏览" : "PV"}</span>
          <strong className="telemetry-num" data-testid="hud-telemetry-pv">{pvDisplay}</strong>
        </span>
        <span className="telemetry-sep" aria-hidden="true">·</span>
        <span className="telemetry-metric telemetry-cell-vercount" title={vercountTitle}>
          <span>{zh ? "总访客" : "UV"}</span>
          <strong className="telemetry-num" data-testid="hud-telemetry-uv">{uvDisplay}</strong>
        </span>
        <span className="telemetry-sep" aria-hidden="true">·</span>
        <span className="telemetry-metric telemetry-cell-worker" title={workerTitle}>
          <span>{zh ? "在线" : "Online"}</span>
          <strong className="telemetry-num" data-testid="hud-telemetry-online">{onlineDisplay}</strong>
        </span>
        <span className="telemetry-sep" aria-hidden="true">·</span>
        <span className="telemetry-metric telemetry-cell-worker" title={workerTitle}>
          <span>{zh ? "今日" : "Today"}</span>
          <strong className="telemetry-num" data-testid="hud-telemetry-today">{todayDisplay}</strong>
        </span>
      </button>
    </div>
  );
}
