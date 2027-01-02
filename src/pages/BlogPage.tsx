import { useMemo, useState } from "react";
import { Calendar, Clock, List, Rss, Search, Tag, Rows3 } from "lucide-react";
import { CONTENT, POSTS } from "@/data/content-types";
import { useStudio } from "@/context/StudioContext";

export function BlogPage() {
  const { lang, openPost } = useStudio();
  const zh = lang === "zh";

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [tag, setTag] = useState<string>("all");
  const [view, setView] = useState<"cards" | "archive">("cards");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return POSTS.filter(p => {
      if (category !== "all" && p.category !== category) return false;
      if (tag !== "all" && !p.tags.includes(tag)) return false;
      if (q && !p.searchText.includes(q)) return false;
      return true;
    });
  }, [query, category, tag]);

  const byYear = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const p of filtered) {
      const year = p.date.slice(0, 4) || "2027";
      const arr = map.get(year) || [];
      arr.push(p);
      map.set(year, arr);
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  return (
    <section className="page-wrap">
      <div className="container">
        <div className="section-head">
          <div>
            <p className="section-kicker">ENGINEERING BLOG · MARKDOWN PIPELINE</p>
            <h1 className="section-title">{zh ? "工程博客" : "Engineering Blog"}</h1>
            <p className="section-sub">
              {zh
                ? `共 ${POSTS.length} 篇深度文章 · 本地 content/posts/*.md 编译生成，支持 Obsidian Callout、Shiki 双主题高亮、Mermaid 与 RSS。`
                : `${POSTS.length} articles compiled from content/posts/*.md with Obsidian Callouts, Shiki dual-theme highlighting, Mermaid & RSS.`}
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <a
              href="/rss.xml"
              target="_blank"
              rel="noreferrer"
              className="btn btn-ghost"
              data-testid="blog-rss-link"
            >
              <Rss size={14} />
              RSS
            </a>
            <div className="segmented" role="tablist" aria-label="Blog view">
              <button
                type="button"
                role="tab"
                aria-selected={view === "cards"}
                className={`seg-btn${view === "cards" ? " active" : ""}`}
                onClick={() => setView("cards")}
              >
                <Rows3 size={14} />
                {zh ? "文章列表" : "Cards"}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === "archive"}
                className={`seg-btn${view === "archive" ? " active" : ""}`}
                onClick={() => setView("archive")}
                data-testid="blog-view-archive"
              >
                <List size={14} />
                {zh ? "时间轴归档" : "Archive"}
              </button>
            </div>
          </div>
        </div>

        <div className="blog-controls">
          <div className="blog-search-box">
            <Search size={15} color="var(--ink-muted)" aria-hidden="true" />
            <input
              type="search"
              className="blog-search-input"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={zh ? "全文检索文章标题、正文或标签…" : "Full-text search posts, body, or tags..."}
              aria-label={zh ? "全文检索博客" : "Search blog posts"}
              data-testid="blog-search-input"
            />
          </div>

          <div className="segmented" role="group" aria-label="Category filter">
            <button
              type="button"
              className={`seg-btn${category === "all" ? " active" : ""}`}
              onClick={() => setCategory("all")}
            >
              {zh ? `全部 (${POSTS.length})` : `All (${POSTS.length})`}
            </button>
            {CONTENT.categories.map(c => (
              <button
                key={c.name}
                type="button"
                className={`seg-btn${category === c.name ? " active" : ""}`}
                onClick={() => setCategory(c.name)}
              >
                {c.name} ({c.count})
              </button>
            ))}
          </div>
        </div>

        <div className="filter-pills" aria-label="Tag filter">
          <button
            type="button"
            className={`filter-pill${tag === "all" ? " active" : ""}`}
            onClick={() => setTag("all")}
          >
            <Tag size={12} />
            {zh ? "全部标签" : "All tags"}
          </button>
          {CONTENT.tags.map(tItem => (
            <button
              key={tItem.name}
              type="button"
              className={`filter-pill${tag === tItem.name ? " active" : ""}`}
              onClick={() => setTag(prev => (prev === tItem.name ? "all" : tItem.name))}
            >
              #{tItem.name} · {tItem.count}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="roadmap-card">
            <p style={{ margin: 0, color: "var(--ink-secondary)" }}>
              {zh ? "没有匹配的文章，试试更换关键词或重置筛选。" : "No matching posts found. Try clearing filters."}
            </p>
          </div>
        ) : view === "archive" ? (
          <div data-testid="blog-archive-list">
            {byYear.map(([year, list]) => (
              <div key={year} className="archive-year-group">
                <h2 className="archive-year">{year}</h2>
                <div className="archive-list">
                  {list.map(post => (
                    <button
                      key={post.slug}
                      type="button"
                      className="archive-row"
                      onClick={() => openPost(post.slug)}
                    >
                      <span style={{ fontWeight: 500 }}>
                        {zh ? post.title : (post.titleEn || post.title)}
                      </span>
                      <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--ink-muted)", flexShrink: 0 }}>
                        {post.date} · {post.category}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="post-list" data-testid="blog-post-list">
            {filtered.map(post => (
              <article
                key={post.slug}
                className="post-card"
                onClick={() => openPost(post.slug)}
                data-testid={`post-card-${post.slug}`}
              >
                <div className="post-meta-row">
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Calendar size={12} />
                    {post.date}
                  </span>
                  <span className="work-ring-tag">{post.category}</span>
                  {post.series && <span className="chip">{post.series}</span>}
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Clock size={12} />
                    {zh ? `${post.readingMinutes} 分钟 · ${post.words} 字` : `${post.readingMinutes} min read`}
                  </span>
                </div>

                <h2 className="post-title">{zh ? post.title : (post.titleEn || post.title)}</h2>
                <p className="post-summary">{zh ? post.summary : (post.summaryEn || post.summary)}</p>

                <div className="chip-list" style={{ marginBottom: 0 }}>
                  {post.tags.map(tg => (
                    <span key={tg} className="chip">
                      #{tg}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
