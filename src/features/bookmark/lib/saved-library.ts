/**
 * Unified Saved Items model — posts, clips, news, courses.
 */

import { postVideoUri } from '@/features/feed/components/FeedPostVideo';
import type { FeedPost } from '@/features/feed/types/feed.types';
import type { CourseCard } from '@/features/learn/types/course.types';
import type { NewsArticle } from '@/features/news/types/news.types';

export const SAVED_KINDS = ['all', 'posts', 'clips', 'news', 'courses'] as const;

export type SavedKindFilter = (typeof SAVED_KINDS)[number];

export type SavedItemKind = 'post' | 'clip' | 'news' | 'course';

export type SavedSort = 'newest' | 'oldest' | 'title';

export type SavedLibraryItem = {
  id: string;
  kind: SavedItemKind;
  title: string;
  excerpt: string;
  savedAt: string;
  post?: FeedPost;
  article?: NewsArticle;
  course?: CourseCard;
};

export const SAVED_TAB_LABELS: Record<SavedKindFilter, string> = {
  all: 'All',
  posts: 'Posts',
  clips: 'Clips',
  news: 'News',
  courses: 'Courses',
};

export const SAVED_SORT_OPTIONS: Array<{ value: SavedSort; label: string }> = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'title', label: 'A–Z' },
];

export function isClipPost(post: FeedPost): boolean {
  return post.type === 'video' || Boolean(postVideoUri(post));
}

export function fromFeedPost(post: FeedPost): SavedLibraryItem {
  const clip = isClipPost(post);
  const text = post.content?.trim() || '';
  return {
    id: `post:${post.id}`,
    kind: clip ? 'clip' : 'post',
    title: text.slice(0, 90) || (clip ? 'Saved clip' : 'Saved post'),
    excerpt: text,
    savedAt: post.createdAt,
    post,
  };
}

export function fromNewsArticle(article: NewsArticle): SavedLibraryItem {
  return {
    id: `news:${article.id}`,
    kind: 'news',
    title: article.title,
    excerpt: article.dek || '',
    savedAt: article.publishedAt || '',
    article,
  };
}

export function fromWishlistCourse(
  course: CourseCard,
  wishlistedAt: string | null,
): SavedLibraryItem {
  return {
    id: `course:${course.id}`,
    kind: 'course',
    title: course.title,
    excerpt: course.description || '',
    savedAt: wishlistedAt || course.publishedAt || course.createdAt || '',
    course,
  };
}

export function filterSavedItems(
  items: SavedLibraryItem[],
  tab: SavedKindFilter,
  query: string,
  sort: SavedSort,
): SavedLibraryItem[] {
  const needle = query.trim().toLowerCase();
  const kindMap: Record<Exclude<SavedKindFilter, 'all'>, SavedItemKind> = {
    posts: 'post',
    clips: 'clip',
    news: 'news',
    courses: 'course',
  };

  let next = items;
  if (tab !== 'all') {
    const kind = kindMap[tab];
    next = next.filter((item) => item.kind === kind);
  }
  if (needle) {
    next = next.filter((item) => {
      const hay = `${item.title} ${item.excerpt}`.toLowerCase();
      return hay.includes(needle);
    });
  }

  const sorted = [...next];
  sorted.sort((a, b) => {
    if (sort === 'title') {
      return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
    }
    const aTime = new Date(a.savedAt).getTime() || 0;
    const bTime = new Date(b.savedAt).getTime() || 0;
    return sort === 'oldest' ? aTime - bTime : bTime - aTime;
  });
  return sorted;
}

export function isSavedKindFilter(value: unknown): value is SavedKindFilter {
  return SAVED_KINDS.includes(value as SavedKindFilter);
}
