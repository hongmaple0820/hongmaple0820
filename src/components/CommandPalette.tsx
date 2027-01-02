import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Compass, ExternalLink, Feather, Globe, Languages, Layers, Moon, Radio, Search, Sparkles, Sun } from "lucide-react";
import { ALL_WORKS } from "@/data/works-data.mjs";
import { MOMENTS, POSTS } from "@/data/content-types";
import { NOW_LAB } from "@/data/now-data";
import { useStudio } from "@/context/StudioContext";
import type { RoutePath } from "@/data/i18n";

interface CommandItem {
  id: string;
  group: "actions" | "pages" | "posts" | "works";
  label: string;
  sub: string;
  keywords: string;
  icon: React.ReactNode;
  run: () => void;
}

export function CommandPalette() {
  const {
    cmdOpen,
    setCmdOpen,
    theme,
    toggleTheme,
    lang,
    toggleLang,
    t,
    navigate,
    openPost,
    openWorkById,
    requestGlobeFocus
  } = useStudio();
  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (cmdOpen) {
      setQuery("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [cmdOpen]);

  const items = useMemo<CommandItem[]>(() => {
    const zh = lang === "zh";
    const actions: CommandItem[] = [
      {
        id: "act-theme",
        group: "actions",
        label: t.cmd.actions.toggleTheme,
        sub: theme === "dark" ? "DARK -> LIGHT" : "LIGHT -> DARK",
        keywords: "theme dark light 主题 深色 浅色 暖纸白",
        icon: theme === "dark" ? <Sun size={15} /> : <Moon size={15} />,
        run: toggleTheme
      },
      {
        id: "act-lang",
        group: "actions",
        label: t.cmd.actions.toggleLang,
        sub: zh ? "ZH -> EN" : "EN -> ZH",
        keywords: "language zh en 语言 中文 english",
        icon: <Languages size={15} />,
        run: toggleLang
      },
      {
        id: "act-globe-fs",
        group: "actions",
        label: t.cmd.actions.globeFs,
        sub: "4K · 24× ZOOM",
        keywords: "globe earth fullscreen 3d 地球仪 全屏",
        icon: <Globe size={15} />,
        run: () => navigate("/", { openGlobeFs: true })
      },
      {
        id: "act-starmap",
        group: "actions",
        label: t.cmd.actions.starMap,
        sub: "14-STAR 3D",
        keywords: "starmap constellation works 3d 星图 作品",
        icon: <Sparkles size={15} />,
        run: () => navigate("/works", { worksView: "starmap" })
      },
      {
        id: "act-pulse",
        group: "actions",
        label: t.cmd.actions.locatePulse,
        sub: zh ? NOW_LAB.locationZh : NOW_LAB.locationEn,
        keywords: "pulse commit now lab 脉冲 构建 坐标",
        icon: <Radio size={15} />,
        run: () =>
          requestGlobeFocus({
            lat: NOW_LAB.lat,
            lon: NOW_LAB.lon,
            zoom: 4.8,
            workId: NOW_LAB.latestCommit.workId
          })
      },
      {
        id: "act-community",
        group: "actions",
        label: t.cmd.actions.openCommunity,
        sub: "EXTERNAL ↗",
        keywords: "scale-os community 开源 社区 主站",
        icon: <ExternalLink size={15} />,
        run: () => window.open("https://scale-os.hongmaple.top/", "_blank", "noopener,noreferrer")
      }
    ];

    const pageEntries: Array<{ path: RoutePath; label: string; kw: string }> = [
      { path: "/", label: t.nav.home, kw: "home 首页 地球仪" },
      { path: "/works", label: t.nav.works, kw: "works portfolio 作品 星图" },
      { path: "/blog", label: t.nav.blog, kw: "blog posts markdown 博客 文章 rss" },
      { path: "/moments", label: t.nav.moments, kw: `moments notes 随笔 动态 ${MOMENTS.length}` },
      { path: "/guestbook", label: t.nav.guestbook, kw: "guestbook giscus 留言板" },
      { path: "/stats", label: t.nav.stats, kw: "stats analytics umami github 数据 看板" }
    ];

    const pages: CommandItem[] = pageEntries.map(p => ({
      id: `page-${p.path}`,
      group: "pages",
      label: p.label,
      sub: p.path,
      keywords: p.kw,
      icon: p.path === "/moments" ? <Feather size={15} /> : <Compass size={15} />,
      run: () => navigate(p.path)
    }));

    const posts: CommandItem[] = POSTS.map(p => ({
      id: `post-${p.slug}`,
      group: "posts",
      label: zh ? p.title : (p.titleEn || p.title),
      sub: `${p.date} · ${p.category}`,
      keywords: p.searchText,
      icon: <BookOpen size={15} />,
      run: () => openPost(p.slug)
    }));

    const works: CommandItem[] = ALL_WORKS.map(w => ({
      id: `work-${w.id}`,
      group: "works",
      label: w.name,
      sub: zh ? w.taglineZh : w.tagline,
      keywords: `${w.name} ${w.tagline} ${w.taglineZh} ${w.tags} ${w.tagsEn}`,
      icon: <Layers size={15} />,
      run: () => openWorkById(w.id)
    }));

    return [...actions, ...pages, ...posts, ...works];
  }, [lang, theme, t, toggleTheme, toggleLang, navigate, openPost, openWorkById, requestGlobeFocus]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      it =>
        it.label.toLowerCase().includes(q) ||
        it.sub.toLowerCase().includes(q) ||
        it.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!cmdOpen) return null;

  const execute = (item: CommandItem) => {
    setCmdOpen(false);
    item.run();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx(prev => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx(prev => (filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === "Enter" && filtered[activeIdx]) {
      e.preventDefault();
      execute(filtered[activeIdx]);
    }
  };

  const zh = lang === "zh";
  const groupLabels: Record<CommandItem["group"], string> = {
    actions: t.cmd.groups.actions,
    pages: t.cmd.groups.pages,
    posts: zh ? `工程博客 (${POSTS.length})` : `Blog Posts (${POSTS.length})`,
    works: t.cmd.groups.works
  };
  const groups: Array<CommandItem["group"]> = ["actions", "posts", "pages", "works"];

  return (
    <div
      className="backdrop backdrop-center"
      role="dialog"
      aria-modal="true"
      aria-label="Global Command Palette"
      data-testid="cmd-palette"
      onClick={() => setCmdOpen(false)}
    >
      <div className="cmd-modal" onClick={e => e.stopPropagation()} onKeyDown={onKeyDown}>
        <div className="cmd-input-row">
          <Search size={16} color="var(--ink-muted)" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={t.cmd.placeholder}
            aria-label={t.cmd.placeholder}
          />
          <kbd className="kbd">ESC</kbd>
        </div>

        <div className="cmd-list">
          {filtered.length === 0 ? (
            <div className="cmd-empty">{t.cmd.empty}</div>
          ) : (
            groups.map(group => {
              const bucket = filtered.filter(i => i.group === group);
              if (!bucket.length) return null;
              return (
                <div key={group}>
                  <div className="cmd-group-label">{groupLabels[group]}</div>
                  {bucket.map(item => {
                    const globalIdx = filtered.indexOf(item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={`cmd-item${globalIdx === activeIdx ? " selected" : ""}`}
                        onMouseEnter={() => setActiveIdx(globalIdx)}
                        onClick={() => execute(item)}
                      >
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                          {item.icon}
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {item.label}
                          </span>
                        </span>
                        <span className="cmd-item-sub" style={{ flexShrink: 0 }}>{item.sub}</span>
                      </button>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
