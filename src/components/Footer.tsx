import { useStudio } from "@/context/StudioContext";
import { SiteTelemetryHud } from "@/components/SiteTelemetryHud";

export function Footer() {
  const { t, setCmdOpen } = useStudio();
  return (
    <footer className="studio-footer">
      <div className="container footer-stack">
        <SiteTelemetryHud variant="compact" />
        <div className="footer-inner">
          <span>{t.footer.tagline}</span>
          <div className="footer-links">
            <a href="https://scale-os.hongmaple.top/" target="_blank" rel="noreferrer">
              scale-os.hongmaple.top
            </a>
            <a href="https://github.com/hongmaple0820" target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href="https://gitee.com/hongmaple" target="_blank" rel="noreferrer">
              Gitee
            </a>
            <a href="https://x.com/hongmaple0820" target="_blank" rel="noreferrer">
              X
            </a>
            <button type="button" className="inline-link" onClick={() => setCmdOpen(true)}>
              {t.footer.shortcut}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
