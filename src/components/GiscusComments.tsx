import { useEffect, useRef } from "react";
import { ExternalLink, MessageSquare } from "lucide-react";
import { GISCUS_CONFIG, isGiscusReady } from "@/data/giscus-config";
import { useStudio } from "@/context/StudioContext";

interface GiscusCommentsProps {
  mode: "post" | "guestbook";
  term?: string;
}

export function GiscusComments({ mode, term }: GiscusCommentsProps) {
  const { theme, lang } = useStudio();
  const hostRef = useRef<HTMLDivElement>(null);
  const ready = isGiscusReady(mode);
  const zh = lang === "zh";

  const giscusTheme = theme === "light" ? "light" : "dark_dimmed";
  const giscusLang = lang === "en" ? "en" : "zh-CN";
  const category = mode === "guestbook"
    ? (GISCUS_CONFIG.guestbookCategoryId ? GISCUS_CONFIG.guestbookCategory : GISCUS_CONFIG.commentsCategory)
    : GISCUS_CONFIG.commentsCategory;
  const categoryId = mode === "guestbook"
    ? (GISCUS_CONFIG.guestbookCategoryId || GISCUS_CONFIG.commentsCategoryId)
    : GISCUS_CONFIG.commentsCategoryId;

  // Mount Giscus script when configured
  useEffect(() => {
    const container = hostRef.current;
    if (!container || !ready) return;

    container.replaceChildren();
    const script = document.createElement("script");
    script.src = "https://giscus.app/client.js";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.setAttribute("data-repo", GISCUS_CONFIG.repo);
    script.setAttribute("data-repo-id", GISCUS_CONFIG.repoId);
    script.setAttribute("data-category", category);
    script.setAttribute("data-category-id", categoryId);
    script.setAttribute("data-mapping", mode === "guestbook" ? "specific" : "pathname");
    if (mode === "guestbook") {
      script.setAttribute("data-term", term || GISCUS_CONFIG.guestbookTerm);
    }
    script.setAttribute("data-strict", "0");
    script.setAttribute("data-reactions-enabled", "1");
    script.setAttribute("data-emit-metadata", "0");
    script.setAttribute("data-input-position", "top");
    script.setAttribute("data-theme", giscusTheme);
    script.setAttribute("data-lang", giscusLang);
    script.setAttribute("data-loading", "lazy");
    container.appendChild(script);
  }, [ready, mode, term, category, categoryId]);

  // Live theme + language sync without reloading the iframe
  useEffect(() => {
    if (!ready) return;
    const iframe = hostRef.current?.querySelector<HTMLIFrameElement>("iframe.giscus-frame");
    if (!iframe?.contentWindow) return;
    iframe.contentWindow.postMessage(
      {
        giscus: {
          setConfig: {
            theme: giscusTheme,
            lang: giscusLang
          }
        }
      },
      "https://giscus.app"
    );
  }, [ready, giscusTheme, giscusLang]);

  return (
    <section className="giscus-wrap" data-testid={`giscus-${mode}`} aria-label={zh ? "评论与互动区" : "Comments"}>
      <div className="giscus-head">
        <div className="giscus-title-row">
          <MessageSquare size={16} color="var(--accent-ink)" aria-hidden="true" />
          <h3>{mode === "guestbook" ? (zh ? "访客留言区 · GitHub Discussions" : "Guestbook · GitHub Discussions") : (zh ? "文章评论 · Giscus" : "Discussion · Giscus")}</h3>
        </div>
        <span className="chip">{GISCUS_CONFIG.repo}</span>
      </div>

      {ready ? (
        <div ref={hostRef} className="giscus-host" />
      ) : (
        <div className="giscus-setup-card" data-testid="giscus-setup-hint">
          <p className="giscus-setup-lead">
            {zh
              ? "Giscus 评论引擎已就绪（仓库 ID R_kgDOWmNHqw 已绑定）。只需在 GitHub 仓库完成 2 步启用，即可免服务器接收评论与留言："
              : "Giscus engine is wired (repoId R_kgDOWmNHqw bound). Complete two quick GitHub steps to activate live zero-ops discussions:"}
          </p>
          <ol className="giscus-setup-steps">
            <li>
              {zh
                ? "在仓库 Settings → General → Features 勾选开启 Discussions，并安装 Giscus GitHub App。"
                : "Enable Discussions under repo Settings -> General -> Features and install the Giscus GitHub App."}
            </li>
            <li>
              {zh
                ? "创建 Comments 与 Guestbook 两个讨论分类，将对应 Category ID 填入 src/data/giscus-config.ts（或 GitHub Actions 环境变量 VITE_GISCUS_CATEGORY_ID / VITE_GISCUS_GUESTBOOK_CATEGORY_ID）。"
                : "Create Comments and Guestbook categories, then set their Category IDs in src/data/giscus-config.ts (or VITE_GISCUS_* env vars)."}
            </li>
          </ol>
          <div className="giscus-setup-actions">
            <a
              href={`https://github.com/${GISCUS_CONFIG.repo}/settings`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              {zh ? "前往仓库开启 Discussions" : "Open Repo Settings"}
              <ExternalLink size={14} />
            </a>
            <a
              href="https://giscus.app/zh-CN"
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
            >
              {zh ? "打开 giscus.app 获取 Category ID" : "Open giscus.app"}
              <ExternalLink size={14} />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
