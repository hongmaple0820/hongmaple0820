import { useEffect, useState } from "react";
import { ArrowLeft, Calendar, Clock, Layers } from "lucide-react";
import { CONTENT, getPostBySlug, POSTS } from "@/data/content-types";
import { useStudio } from "@/context/StudioContext";
import { MarkdownBody } from "@/components/MarkdownBody";
import { GiscusComments } from "@/components/GiscusComments";

export function PostPage({ slug }: { slug: string }) {
  const { lang, navigate, openPost } = useStudio();
  const zh = lang === "zh";
  const post = getPostBySlug(slug);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    if (!post?.toc.length) return;
    setActiveId(post.toc[0].id);

    const headings = post.toc
      .map(item => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (!headings.length) return;

    const io = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(e => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: "-84px 0px -65% 0px", threshold: 0.05 }
    );

    headings.forEach(h => io.observe(h));
    return () => io.disconnect();
  }, [post]);

  if (!post) {
    return (
      <section className="page-wrap">
        <div className="container">
          <div className="roadmap-card">
            <h1 className="section-title" style={{ marginBottom: 12 }}>
              {zh ? "未找到该文章" : "Article not found"}
            </h1>
            <button type="button" className="btn btn-primary" onClick={() => navigate("/blog")}>
              <ArrowLeft size={14} />
              {zh ? "返回博客列表" : "Back to Blog"}
            </button>
          </div>
        </div>
      </section>
    );
  }

  const idx = POSTS.findIndex(p => p.slug === post.slug);
  const prevPost = idx > 0 ? POSTS[idx - 1] : null;
  const nextPost = idx >= 0 && idx < POSTS.length - 1 ? POSTS[idx + 1] : null;
  const seriesPeers = post.series ? CONTENT.series[post.series] || [] : [];

  return (
    <section className="page-wrap">
      <div className="container">
        <div style={{ marginBottom: 20 }}>
          <button type="button" className="inline-link" onClick={() => navigate("/blog")}>
            <ArrowLeft size={14} />
            {zh ? "返回博客列表" : "All Articles"}
          </button>
        </div>

        <div className="post-layout">
          <article className="post-article" data-testid="post-detail">
            <header className="post-header">
              <div className="post-meta-row">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Calendar size={12} />
                  {post.date}
                </span>
                <span className="work-ring-tag">{post.category}</span>
                {post.series && (
                  <span className="chip" style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                    <Layers size={11} />
                    {post.series}
                  </span>
                )}
                <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                  <Clock size={12} />
                  {zh ? `约 ${post.readingMinutes} 分钟 · ${post.words} 字` : `${post.readingMinutes} min read`}
                </span>
              </div>

              <h1 className="post-header-title">{post.title}</h1>
              {!zh && post.titleEn && (
                <p style={{ margin: "0 0 10px", fontSize: 15, color: "var(--accent-ink)" }}>
                  {post.titleEn} · (Original Chinese article)
                </p>
              )}
              <p className="post-summary">{zh ? post.summary : (post.summaryEn || post.summary)}</p>

              <div className="chip-list" style={{ marginTop: 14, marginBottom: 0 }}>
                {post.tags.map(tg => (
                  <span key={tg} className="chip">
                    #{tg}
                  </span>
                ))}
              </div>
            </header>

            <MarkdownBody html={post.html} hasMermaid={post.hasMermaid} />

            {seriesPeers.length > 1 && (
              <div className="callout callout-info" style={{ marginTop: 32 }}>
                <div className="callout-title">
                  <span className="callout-badge">SERIES</span>
                  <span>{post.series}</span>
                </div>
                <div className="callout-body">
                  {seriesPeers.map(item => (
                    <div key={item.slug} style={{ marginBottom: 6 }}>
                      <button
                        type="button"
                        className="inline-link"
                        style={{ fontWeight: item.slug === post.slug ? 700 : 400 }}
                        onClick={() => openPost(item.slug)}
                      >
                        {item.title}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {(prevPost || nextPost) && (
              <div className="post-prev-next">
                {prevPost ? (
                  <button type="button" className="nav-post-card" onClick={() => openPost(prevPost.slug)}>
                    <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-muted)", marginBottom: 4 }}>
                      ← {zh ? "较新一篇" : "Newer"}
                    </span>
                    <strong style={{ fontSize: 14 }}>{prevPost.title}</strong>
                  </button>
                ) : (
                  <div />
                )}
                {nextPost && (
                  <button type="button" className="nav-post-card" onClick={() => openPost(nextPost.slug)}>
                    <span style={{ display: "block", fontSize: 11.5, color: "var(--ink-muted)", marginBottom: 4 }}>
                      {zh ? "较早一篇" : "Older"} →
                    </span>
                    <strong style={{ fontSize: 14 }}>{nextPost.title}</strong>
                  </button>
                )}
              </div>
            )}

            <GiscusComments mode="post" />
          </article>

          {post.toc.length > 0 && (
            <aside className="toc-rail" aria-label={zh ? "文章目录" : "Table of contents"} data-testid="post-toc">
              <p className="toc-title">{zh ? "文章目录 · ON THIS PAGE" : "ON THIS PAGE"}</p>
              <nav className="toc-list">
                {post.toc.map(item => (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={`toc-link lvl-${item.level}${activeId === item.id ? " active" : ""}`}
                    onClick={e => {
                      e.preventDefault();
                      document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth" });
                      setActiveId(item.id);
                    }}
                  >
                    {item.text}
                  </a>
                ))}
              </nav>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}
