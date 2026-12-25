/**
 * Public news hub — `/news/*`.
 */

import { apiRequest } from '@/shared/api';
import type {
  NewsArticleDetail,
  NewsListPage,
  NewsTab,
  NewsTrending,
} from '@/features/news/types/news.types';

export const newsApi = {
  list(params: {
    tab?: NewsTab;
    category?: string;
    cursor?: string | null;
    limit?: number;
    token?: string | null;
  }) {
    const search = new URLSearchParams();
    if (params.tab) search.set('tab', params.tab);
    if (params.category) search.set('category', params.category);
    if (params.cursor) search.set('cursor', params.cursor);
    if (params.limit) search.set('limit', String(params.limit));
    const qs = search.toString();
    return apiRequest<NewsListPage>(`/news${qs ? `?${qs}` : ''}`, {
      token: params.token,
    });
  },

  breaking() {
    return apiRequest<{ items: NewsListPage['items'] }>('/news/breaking');
  },

  topStories() {
    return apiRequest<{ items: NewsListPage['items'] }>('/news/top-stories');
  },

  trending() {
    return apiRequest<NewsTrending>('/news/trending');
  },

  getBySlug(slug: string, token?: string | null) {
    return apiRequest<NewsArticleDetail>(
      `/news/${encodeURIComponent(slug)}`,
      { token },
    );
  },

  toggleBookmark(id: string, token: string) {
    return apiRequest<{ bookmarked: boolean }>(`/news/${id}/bookmark`, {
      method: 'POST',
      token,
    });
  },
};
