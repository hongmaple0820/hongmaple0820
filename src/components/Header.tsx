import { useState } from "react";
import { ArrowUpRight, Menu, Moon, Search, Sun, X } from "lucide-react";
import { useStudio } from "@/context/StudioContext";
import type { RoutePath } from "@/data/i18n";

const NAV_ITEMS: Array<{ path: RoutePath; key: "home" | "works" | "blog" | "moments" | "guestbook" | "stats" }> = [
  { path: "/", key: "home" },
  { path: "/works", key: "works" },
  { path: "/blog", key: "blog" },
  { path: "/moments", key: "moments" },
  { path: "/guestbook", key: "guestbook" },
  { path: "/stats", key: "stats" }
];

export function Header() {
  const { theme, toggleTheme, lang, toggleLang, t, route, navigate, setCmdOpen } = useStudio();
  const [mobileOpen, setMobileOpen] = useState(false);

  const onNav = (path: RoutePath) => {
    navigate(path);
    setMobileOpen(false);
  };

  return (
    <header className="studio-header">
      <div className="container header-inner">
        <a
          href="/"
          className="brand-link"
          onClick={e => {
            e.preventDefault();
            onNav("/");
          }}
        >
          <span className="brand-mark" aria-hidden="true">H</span>
          <span className="brand-text">
            {t.brand}
            <span className="brand-sub">{t.brandSub}</span>
          </span>
        </a>

        <nav className="nav-links" aria-label="Primary navigation">
          {NAV_ITEMS.map(item => (
            <a
              key={item.path}
              href={item.path}
              className={`nav-link${route === item.path ? " active" : ""}`}
              aria-current={route === item.path ? "page" : undefined}
              onClick={e => {
                e.preventDefault();
                onNav(item.path);
              }}
            >
              {t.nav[item.key]}
            </a>
          ))}
          <a
            href="https://scale-os.hongmaple.top/"
            target="_blank"
            rel="noreferrer"
            className="nav-ext"
          >
            {t.nav.community}
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="cmd-trigger"
            onClick={() => setCmdOpen(true)}
            aria-label="Open command palette"
            data-testid="cmd-trigger"
          >
            <Search size={13} aria-hidden="true" />
            <span className="cmd-trigger-label">{lang === "zh" ? "命令" : "Search"}</span>
            <kbd className="kbd">⌘K</kbd>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={toggleLang}
            aria-label="Switch language"
            data-testid="lang-toggle"
          >
            {lang === "zh" ? "EN" : "中文"}
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            data-testid="theme-toggle"
          >
            {theme === "dark" ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
          </button>

          <button
            type="button"
            className="icon-btn mobile-menu-btn"
            onClick={() => setMobileOpen(prev => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div className={`mobile-drawer${mobileOpen ? " open" : ""}`}>
        {NAV_ITEMS.map(item => (
          <a
            key={item.path}
            href={item.path}
            className={`nav-link${route === item.path ? " active" : ""}`}
            onClick={e => {
              e.preventDefault();
              onNav(item.path);
            }}
          >
            {t.nav[item.key]}
          </a>
        ))}
        <a
          href="https://scale-os.hongmaple.top/"
          target="_blank"
          rel="noreferrer"
          className="nav-link"
        >
          {t.nav.community} ↗
        </a>
      </div>
    </header>
  );
}
