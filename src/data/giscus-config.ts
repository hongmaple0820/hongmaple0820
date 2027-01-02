// Centralized Giscus (GitHub Discussions) configuration for HongMaple v8.
// Repository ID verified from GitHub GraphQL API for hongmaple0820/hongmaple0820.
// Once GitHub Discussions is enabled on the repository and the Giscus GitHub App is installed,
// fill `commentsCategoryId` and `guestbookCategoryId` (or inject via VITE_GISCUS_* env vars).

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
  commentsCategoryId: env.VITE_GISCUS_CATEGORY_ID || "",
  guestbookCategory: env.VITE_GISCUS_GUESTBOOK_CATEGORY || "Guestbook",
  guestbookCategoryId: env.VITE_GISCUS_GUESTBOOK_CATEGORY_ID || "",
  guestbookTerm: "HongMaple Studio Guestbook"
};

export function isGiscusReady(mode: "post" | "guestbook"): boolean {
  if (!GISCUS_CONFIG.repo || !GISCUS_CONFIG.repoId) return false;
  const catId = mode === "guestbook"
    ? (GISCUS_CONFIG.guestbookCategoryId || GISCUS_CONFIG.commentsCategoryId)
    : GISCUS_CONFIG.commentsCategoryId;
  return Boolean(catId && catId.trim().length > 0);
}
