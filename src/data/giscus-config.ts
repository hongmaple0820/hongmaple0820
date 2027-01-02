// Centralized Giscus (GitHub Discussions) configuration for HongMaple v8.
// Repository ID & Discussion Category IDs verified from GitHub GraphQL API for hongmaple0820/hongmaple0820:
//   - Comments  (DIC_kwDOWmNHq84DPAcU): Dedicated category for per-post pathname comments
//   - Guestbook (DIC_kwDOWmNHq84DPAcV): Dedicated category for the Studio Guestbook
// All values remain overridable via VITE_GISCUS_* environment variables.

export interface GiscusSettings {
  repo: `${string}/${string}`;
  repoId: string;
  commentsCategory: string;
  commentsCategoryId: string;
  guestbookCategory: string;
  guestbookCategoryId: string;
  guestbookTerm: string;
}

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};

export const GISCUS_CONFIG: GiscusSettings = {
  repo: "hongmaple0820/hongmaple0820",
  repoId: env.VITE_GISCUS_REPO_ID || "R_kgDOWmNHqw",
  commentsCategory: env.VITE_GISCUS_CATEGORY || "Comments",
  commentsCategoryId: env.VITE_GISCUS_CATEGORY_ID || "DIC_kwDOWmNHq84DPAcU",
  guestbookCategory: env.VITE_GISCUS_GUESTBOOK_CATEGORY || "Guestbook",
  guestbookCategoryId: env.VITE_GISCUS_GUESTBOOK_CATEGORY_ID || "DIC_kwDOWmNHq84DPAcV",
  guestbookTerm: "HongMaple Studio Guestbook"
};

export function isGiscusReady(mode: "post" | "guestbook"): boolean {
  if (!GISCUS_CONFIG.repo || !GISCUS_CONFIG.repoId) return false;
  const catId = mode === "guestbook"
    ? (GISCUS_CONFIG.guestbookCategoryId || GISCUS_CONFIG.commentsCategoryId)
    : GISCUS_CONFIG.commentsCategoryId;
  return Boolean(catId && catId.trim().length > 0);
}
