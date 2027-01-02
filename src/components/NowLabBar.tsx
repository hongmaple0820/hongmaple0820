import { GitCommitHorizontal, Radio, Tag } from "lucide-react";
import { NOW_LAB } from "@/data/now-data";
import { useStudio } from "@/context/StudioContext";

export function NowLabBar() {
  const { lang, t, atmosphere, requestGlobeFocus } = useStudio();
  const zh = lang === "zh";

  const handleLocatePulse = () => {
    requestGlobeFocus({
      lat: NOW_LAB.lat,
      lon: NOW_LAB.lon,
      zoom: 4.8,
      workId: NOW_LAB.latestCommit.workId
    });
  };

  return (
    <div className="now-bar" role="region" aria-label="Now and Lab telemetry">
      <div className="container now-bar-inner">
        <div className="now-left">
          <span className="now-badge">
            <span className="now-dot" aria-hidden="true" />
            {t.nowBar.live}
          </span>
          <span className="now-focus">{zh ? NOW_LAB.focusZh : NOW_LAB.focusEn}</span>
        </div>

        <div className="now-right">
          <button type="button" className="now-meta-btn" onClick={handleLocatePulse} title={t.nowBar.locate}>
            <GitCommitHorizontal size={13} aria-hidden="true" />
            <span>
              {t.nowBar.latestCommit}: {NOW_LAB.latestCommit.sha} · {zh ? NOW_LAB.locationZh : NOW_LAB.locationEn}
            </span>
          </button>

          <a
            className="now-meta-link"
            href={NOW_LAB.latestRelease.url}
            target="_blank"
            rel="noreferrer"
          >
            <Tag size={12} aria-hidden="true" />
            <span>
              {t.nowBar.release}: {NOW_LAB.latestRelease.name} {NOW_LAB.latestRelease.version}
            </span>
          </a>

          {atmosphere.active && (
            <span className="seasonal-seal" data-testid="seasonal-seal">
              <Radio size={11} aria-hidden="true" />
              {zh ? atmosphere.badgeZh : atmosphere.badgeEn}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
