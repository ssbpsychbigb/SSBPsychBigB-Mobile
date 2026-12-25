/**
 * News hub types — same contract as web `news.types.ts`.
 */

export const NEWS_CATEGORIES = [
  'india',
  'world',
  'politics',
  'science',
  'sports',
  'technology',
  'defence',
  'business',
  'education',
  'entertainment',
  'health',
] as const;

export type NewsCategory = (typeof NEWS_CATEGORIES)[number];

export const NEWS_CATEGORY_LABELS: Record<NewsCategory, string> = {
  india: 'India',
  world: 'World',
  politics: 'Politics',
  science: 'Science',
  sports: 'Sports',
  technology: 'Technology',
  defence: 'Defence',
  business: 'Business',
  education: 'Education',
  entertainment: 'Entertainment',
  health: 'Health',
};

export type NewsTab = 'latest' | 'for-you' | 'following' | 'explore';

export type NewsArticle = {
  id: string;
  slug: string;
  title: string;
  dek: string;
  bodyHtml?: string;
  coverPhotoPath: string;
  category: NewsCategory;
  categoryLabel: string;
  tags: string[];
  sourceName: string;
  sourceUrl: string;
  publishedAt: string | null;
  isBreaking: boolean;
  isFeatured: boolean;
  isTopStory: boolean;
  byline: string;
  readTimeMin: number;
  viewCount: number;
  bookmarked?: boolean;
};

export type NewsListPage = {
  items: NewsArticle[];
  featured: NewsArticle | null;
  nextCursor: string | null;
  emptyReason?: 'login' | 'bookmarks';
};

export type NewsTrending = {
  tags: Array<{ tag: string; count: number }>;
};

export type NewsArticleDetail = {
  article: NewsArticle;
  related: NewsArticle[];
};
