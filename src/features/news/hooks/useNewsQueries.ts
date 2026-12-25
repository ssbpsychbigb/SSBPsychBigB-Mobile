/**
 * TanStack Query hooks for the news hub.
 */

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { newsApi } from '@/features/news/api/news.api';
import type { NewsTab } from '@/features/news/types/news.types';

export const newsKeys = {
  hub: (tab: NewsTab, category: string) =>
    ['news', 'hub', tab, category] as const,
  breaking: ['news', 'breaking'] as const,
  top: ['news', 'top'] as const,
  trending: ['news', 'trending'] as const,
  article: (slug: string) => ['news', 'article', slug] as const,
};

export function useNewsHubQuery(tab: NewsTab, category: string) {
  const token = useAuthStore((state) => state.accessToken);
  return useInfiniteQuery({
    queryKey: newsKeys.hub(tab, category),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      newsApi.list({
        tab,
        category: category || undefined,
        cursor: pageParam,
        limit: 12,
        token,
      }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });
}

export function useNewsBreakingQuery() {
  return useQuery({
    queryKey: newsKeys.breaking,
    queryFn: () => newsApi.breaking(),
    staleTime: 60_000,
  });
}

export function useNewsTopStoriesQuery() {
  return useQuery({
    queryKey: newsKeys.top,
    queryFn: () => newsApi.topStories(),
    staleTime: 60_000,
  });
}

export function useNewsTagCatalogQuery(enabled: boolean) {
  const token = useAuthStore((state) => state.accessToken);
  return useQuery({
    queryKey: ['news', 'tag-catalog', token] as const,
    enabled,
    queryFn: () =>
      newsApi.list({
        tab: 'latest',
        limit: 40,
        token,
      }),
    staleTime: 60_000,
  });
}

export function useNewsTrendingQuery() {
  return useQuery({
    queryKey: newsKeys.trending,
    queryFn: () => newsApi.trending(),
    staleTime: 60_000,
  });
}

export function useNewsArticleQuery(slug: string, enabled = true) {
  const token = useAuthStore((state) => state.accessToken);
  return useQuery({
    queryKey: newsKeys.article(slug),
    queryFn: () => newsApi.getBySlug(slug, token),
    enabled: Boolean(slug) && enabled,
  });
}

export function useNewsBookmarkMutation() {
  const token = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => {
      if (!token) {
        throw new Error('Sign in to save stories.');
      }
      return newsApi.toggleBookmark(id, token);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['news'] });
      void queryClient.invalidateQueries({ queryKey: ['saved-library'] });
    },
  });
}
