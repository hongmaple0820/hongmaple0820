import rawContent from "@/generated/content.json";

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface BlogPost {
  slug: string;
  title: string;
  titleEn: string;
  date: string;
  updated: string;
  category: string;
  tags: string[];
  series: string;
  seriesOrder: number;
  featured: boolean;
  summary: string;
  summaryEn: string;
  words: number;
  readingMinutes: number;
  toc: TocItem[];
  hasMermaid: boolean;
  html: string;
  searchText: string;
}

export interface MomentEntry {
  id: string;
  date: string;
  tags: string[];
  html: string;
  plainText: string;
  sourceFile: string;
}

export interface CountBucket {
  name: string;
  count: number;
}

export interface SeriesItem {
  slug: string;
  title: string;
  order: number;
  date: string;
}

export interface CompiledContent {
  generatedAt: string;
  posts: BlogPost[];
  moments: MomentEntry[];
  categories: CountBucket[];
  tags: CountBucket[];
  momentTags: CountBucket[];
  series: Record<string, SeriesItem[]>;
}

export const CONTENT = rawContent as CompiledContent;
export const POSTS = CONTENT.posts;
export const MOMENTS = CONTENT.moments;

export function getPostBySlug(slug: string): BlogPost | undefined {
  return POSTS.find(p => p.slug === slug);
}
