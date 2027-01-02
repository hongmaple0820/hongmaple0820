import { useEffect, useRef } from "react";
import { useStudio } from "@/context/StudioContext";

interface MarkdownBodyProps {
  html: string;
  hasMermaid?: boolean;
  className?: string;
}

function decodeBase64Utf8(b64: string): string {
  try {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  } catch {
    return "";
  }
}

export function MarkdownBody({ html, hasMermaid = false, className = "" }: MarkdownBodyProps) {
  const { theme, lang } = useStudio();
  const containerRef = useRef<HTMLDivElement>(null);

  // Wire Copy buttons on compiled Shiki code blocks
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onClick = async (e: MouseEvent) => {
      const btn = (e.target as HTMLElement)?.closest<HTMLButtonElement>(".code-copy-btn");
      if (!btn) return;
      const b64 = btn.dataset.copyB64 || "";
      const text = decodeBase64Utf8(b64);
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        const orig = btn.textContent || "Copy";
        btn.textContent = lang === "zh" ? "已复制" : "Copied";
        btn.classList.add("copied");
        setTimeout(() => {
          btn.textContent = orig;
          btn.classList.remove("copied");
        }, 1600);
      } catch {
        // Fallback when clipboard API is restricted
      }
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, [html, lang]);

  // Lazy-load and render Mermaid diagrams ONLY when the article contains Mermaid blocks
  useEffect(() => {
    if (!hasMermaid) return;
    const el = containerRef.current;
    if (!el) return;
    let cancelled = false;

    const renderDiagrams = async () => {
      const blocks = Array.from(el.querySelectorAll<HTMLElement>(".mermaid-block"));
      if (!blocks.length) return;
      try {
        const mod = await import("mermaid");
        if (cancelled) return;
        const mermaid = mod.default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "loose",
          theme: theme === "light" ? "neutral" : "dark",
          fontFamily: "Inter, PingFang SC, Microsoft YaHei, sans-serif"
        });
        for (let i = 0; i < blocks.length; i++) {
          const block = blocks[i];
          const b64 = block.dataset.mermaidB64 || "";
          const source = decodeBase64Utf8(b64);
          if (!source) continue;
          const uid = `hm-mermaid-${Date.now()}-${i}`;
          const { svg } = await mermaid.render(uid, source);
          if (cancelled) return;
          block.innerHTML = svg;
          block.dataset.rendered = "true";
        }
      } catch {
        // Keep readable source fallback in <pre class="mermaid">
      }
    };

    renderDiagrams();
    return () => {
      cancelled = true;
    };
  }, [html, hasMermaid, theme]);

  return (
    <div
      ref={containerRef}
      className={`md-prose ${className}`.trim()}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
