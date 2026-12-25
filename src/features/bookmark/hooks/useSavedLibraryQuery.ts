/**
 * One Saved query: post bookmarks, news bookmarks, and course wishlist.
 */

import { useQuery } from '@tanstack/react-query';

import {
  fromFeedPost,
  fromNewsArticle,
  fromWishlistCourse,
  type SavedLibraryItem,
} from '@/features/bookmark/lib/saved-library';
import { feedApi } from '@/features/feed/api/feed.api';
import { courseEngagementApi } from '@/features/learn/api/course-engagement.api';
import { newsApi } from '@/features/news/api/news.api';

export const savedLibraryKeys = {
  all: ['saved-library'] as const,
  list: (session: string) => [...savedLibraryKeys.all, 'list', session] as const,
};

async function loadFeedBookmarks(token: string) {
  const items = [];
  let cursor: string | null = null;
  for (let page = 0; page < 8; page += 1) {
    const result = await feedApi.listBookmarks(token, cursor);
    items.push(...result.items);
    if (!result.hasMore || !result.nextCursor) {
      break;
    }
    cursor = result.nextCursor;
  }
  return items;
}

export function useSavedLibraryQuery(token: string | null) {
  return useQuery({
    queryKey: savedLibraryKeys.list(token || 'guest'),
    enabled: Boolean(token),
    staleTime: 15_000,
    queryFn: async (): Promise<SavedLibraryItem[]> => {
      if (!token) {
        throw new Error('Authentication required');
      }
      const [posts, news, wishlist] = await Promise.all([
        loadFeedBookmarks(token),
        newsApi
          .list({ tab: 'following', token, limit: 40 })
          .then((page) => page.items)
          .catch(() => []),
        courseEngagementApi
          .wishlist(token)
          .then((page) => page.items)
          .catch(() => []),
      ]);

      return [
        ...posts.map(fromFeedPost),
        ...news.map(fromNewsArticle),
        ...wishlist.map((row) => fromWishlistCourse(row.course, row.wishlistedAt)),
      ];
    },
  });
}
