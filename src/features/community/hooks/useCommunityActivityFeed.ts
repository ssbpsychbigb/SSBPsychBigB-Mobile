/**
 * Merge recent posts from joined clubs into one activity stream.
 */

import { useMemo } from 'react';
import { useQueries } from '@tanstack/react-query';

import { communityApi } from '@/features/community/api/community.api';
import { useAuthStore } from '@/features/auth/store/auth.store';
import type { FeedPost } from '@/features/feed/types/feed.types';

export type ClubActivityPost = FeedPost & {
  clubSlug: string;
  clubName: string;
};

/**
 * Up to 8 joined clubs, 12 posts each, newest first.
 */
export function useCommunityActivityFeed(
  clubs: { slug: string; name: string }[],
  enabled = true,
) {
  const token = useAuthStore((state) => state.accessToken);
  const unique = useMemo(() => {
    const seen = new Set<string>();
    const rows: { slug: string; name: string }[] = [];
    for (const club of clubs) {
      if (!club.slug || seen.has(club.slug)) continue;
      seen.add(club.slug);
      rows.push(club);
      if (rows.length === 8) break;
    }
    return rows;
  }, [clubs]);
  const slugKey = unique.map((club) => club.slug).join('|');

  const queries = useQueries({
    queries: unique.map((club) => ({
      queryKey: ['communities', 'activity', club.slug, token || 'guest'],
      enabled: enabled && Boolean(club.slug),
      queryFn: () =>
        communityApi.getFeed(club.slug, {
          limit: 12,
          token,
        }),
      staleTime: 20_000,
    })),
  });

  const dataStamp = queries.map((query) => query.dataUpdatedAt).join(':');
  const posts = useMemo(() => {
    const seen = new Set<string>();
    const merged: ClubActivityPost[] = [];
    queries.forEach((query, index) => {
      const club = unique[index];
      if (!club) return;
      for (const post of query.data?.items ?? []) {
        if (seen.has(post.id)) continue;
        seen.add(post.id);
        merged.push({
          ...post,
          clubSlug: club.slug,
          clubName: club.name,
        });
      }
    });
    merged.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
    return merged.slice(0, 12);
    // dataStamp changes when any club feed updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataStamp, slugKey]);

  return {
    posts,
    isLoading: unique.length > 0 && queries.some((query) => query.isLoading),
  };
}
