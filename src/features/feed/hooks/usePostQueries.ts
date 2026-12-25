/**
 * Single post + saved library queries. Shared by PostDetail, Saved, and Notifications links.
 */

import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { feedApi } from '@/features/feed/api/feed.api';
import { feedKeys } from '@/features/feed/hooks/useFeedQueries';

export const postKeys = {
  all: ['post'] as const,
  detail: (postId: string, session: string) =>
    [...postKeys.all, 'detail', postId, session] as const,
};

export const bookmarkKeys = {
  all: ['bookmarks'] as const,
  list: (session: string) => [...bookmarkKeys.all, 'list', session] as const,
};

export const trashKeys = {
  all: ['trash'] as const,
  list: (session: string) => [...trashKeys.all, 'list', session] as const,
};

export const hashtagKeys = {
  all: ['hashtag'] as const,
  feed: (tag: string, session: string) =>
    [...hashtagKeys.all, 'feed', tag, session] as const,
  trending: (session: string) => [...hashtagKeys.all, 'trending', session] as const,
};

export function usePostQuery(postId: string | undefined, token: string | null) {
  return useQuery({
    queryKey: postKeys.detail(postId || '', token || 'guest'),
    enabled: Boolean(postId),
    queryFn: () => feedApi.getPost(postId as string, token),
    staleTime: 15_000,
  });
}

/**
 * Saved posts and reels (`GET /bookmarks`). Members only.
 */
export function useBookmarksQuery(token: string | null) {
  return useInfiniteQuery({
    queryKey: bookmarkKeys.list(token || 'guest'),
    enabled: Boolean(token),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => feedApi.listBookmarks(token as string, pageParam),
    getNextPageParam: (lastPage) =>
      lastPage?.hasMore ? lastPage.nextCursor : undefined,
    staleTime: 10_000,
  });
}

/**
 * Soft-deleted posts still inside the 30-day recovery window.
 */
export function useTrashQuery(token: string | null) {
  return useInfiniteQuery({
    queryKey: trashKeys.list(token || 'guest'),
    enabled: Boolean(token),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) => feedApi.listTrash(token as string, pageParam),
    getNextPageParam: (lastPage) =>
      lastPage?.hasMore ? lastPage.nextCursor : undefined,
    staleTime: 10_000,
  });
}

export function useRestorePostMutation(token: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (postId: string) =>
      feedApi.restorePost(postId, token as string),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: trashKeys.all });
      void queryClient.invalidateQueries({ queryKey: feedKeys.all });
      void queryClient.invalidateQueries({ queryKey: bookmarkKeys.all });
    },
  });
}

/**
 * Posts tagged with a hashtag (`GET /hashtags/:tag`). Guests allowed.
 */
export function useHashtagFeedQuery(tag: string, token: string | null) {
  const normalized = tag.replace(/^#/, '').trim().toLowerCase();
  return useInfiniteQuery({
    queryKey: hashtagKeys.feed(normalized, token || 'guest'),
    enabled: Boolean(normalized),
    initialPageParam: null as string | null,
    queryFn: ({ pageParam }) =>
      feedApi.getHashtagFeed(normalized, token, pageParam),
    getNextPageParam: (lastPage) =>
      lastPage?.hasMore ? lastPage.nextCursor : undefined,
    staleTime: 15_000,
  });
}

export function useTrendingHashtagsQuery(token: string | null) {
  return useQuery({
    queryKey: hashtagKeys.trending(token || 'guest'),
    queryFn: () => feedApi.getTrendingHashtags(token),
    staleTime: 60_000,
  });
}
