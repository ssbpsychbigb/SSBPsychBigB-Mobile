/**
 * Public universal search — `GET /search`.
 */

import { apiRequest } from '@/shared/api/client';
import type { SearchResults, SearchType } from '@/features/search/types';

export const searchApi = {
  search(params: {
    q: string;
    type?: SearchType;
    token?: string | null;
    signal?: AbortSignal;
  }) {
    const search = new URLSearchParams();
    search.set('q', params.q);
    if (params.type && params.type !== 'all') {
      search.set('type', params.type);
    }
    return apiRequest<SearchResults>(`/search?${search.toString()}`, {
      token: params.token,
      signal: params.signal,
    });
  },
};
