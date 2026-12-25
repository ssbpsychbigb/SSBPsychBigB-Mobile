/**
 * Debounced universal search query.
 */

import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { searchApi } from '@/features/search/api/search.api';
import type { SearchType } from '@/features/search/types';

export const searchQueryKeys = {
  all: ['search'] as const,
  results: (q: string, type: SearchType) => ['search', 'results', q, type] as const,
};

export function useUniversalSearchQuery(q: string, type: SearchType) {
  const token = useAuthStore((state) => state.accessToken);
  const needle = q.trim();
  return useQuery({
    queryKey: searchQueryKeys.results(needle, type),
    queryFn: ({ signal }) => searchApi.search({ q: needle, type, token, signal }),
    enabled: needle.length >= 2,
    staleTime: 20_000,
  });
}
