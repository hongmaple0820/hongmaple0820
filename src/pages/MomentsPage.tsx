import { useMemo, useState } from "react";
import { Feather, Search, Tag } from "lucide-react";
import { CONTENT, MOMENTS } from "@/data/content-types";
import { useStudio } from "@/context/StudioContext";
import { MarkdownBody } from "@/components/MarkdownBody";

export function MomentsPage() {
  const { lang } = useStudio();
  const zh = lang === "zh";
  const [selectedTag, setSelectedTag] = useState<string>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MOMENTS.filter(m => {
      if (selectedTag !== "all" && !m.tags.includes(selectedTag)) return false;
      if (q && !m.plainText.toLowerCase().includes(q) && !m.tags.some(t => t.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [selectedTag, query]);

  return (
    <section className="page-wrap">
      <div className="container">
        <div className="section-head">
          <div>
            <p className="section-kicker">MICRO-MOMENTS · BUILD LOG STREAM</p>
            <h1 className="section-title">{zh ? "随笔与构建动态流" : "Moments & Build Log"}</h1>
            <p className="section-sub">
              {zh
                ? `共 ${MOMENTS.length} 条记录 · 来自 content/moments/*.md，记录开发排障、版本里程碑与碎片思考。`
                : `${MOMENTS.length} micro-posts from content/moments/*.md — build logs, debugging notes, and engineering thoughts.`}
            </p>
          </div>

          <div className="blog-search-box" style={{ maxWidth: 320 }}>
            <Search size={14} color="var(--ink-muted)" aria-hidden="true" />
            <input
              type="search"
              className="blog-search-input"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={zh ? "筛选随笔或标签…" : "Filter moments..."}
              aria-label={zh ? "筛选随笔" : "Filter moments"}
            />
          </div>
        </div>

        <div className="filter-pills">
          <button
            type="button"
            className={`filter-pill${selectedTag === "all" ? " active" : ""}`}
            onClick={() => setSelectedTag("all")}
          >
            <Tag size={12} />
            {zh ? `全部 (${MOMENTS.length})` : `All (${MOMENTS.length})`}
          </button>
          {CONTENT.momentTags.map(tItem => (
            <button
              key={tItem.name}
              type="button"
              className={`filter-pill${selectedTag === tItem.name ? " active" : ""}`}
              onClick={() => setSelectedTag(prev => (prev === tItem.name ? "all" : tItem.name))}
            >
              #{tItem.name} · {tItem.count}
            </button>
          ))}
        </div>

        <div className="moments-timeline" data-testid="moments-timeline">
          {filtered.map(item => (
            <article key={item.id} className="moment-card" data-testid="moment-card">
              <div className="moment-head">
                <span className="moment-date" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <Feather size={12} />
                  {item.date}
                </span>
                <div className="chip-list" style={{ marginBottom: 0 }}>
                  {item.tags.map(tg => (
                    <button
                      key={tg}
                      type="button"
                      className="chip"
                      onClick={() => setSelectedTag(prev => (prev === tg ? "all" : tg))}
                    >
                      #{tg}
                    </button>
                  ))}
                </div>
              </div>
              <MarkdownBody html={item.html} className="moment-body" />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
