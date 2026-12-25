/**
 * Defence AI mentor — `/ai/status`, `/ai/mentor/chat`.
 */

import { apiRequest } from '@/shared/api';
import type {
  AiChatReply,
  AiStatus,
  MentorSuggestion,
} from '@/features/ai/types/ai.types';

export const aiApi = {
  status(token?: string | null) {
    return apiRequest<AiStatus>('/ai/status', { token });
  },

  suggestions(token: string, exam?: string) {
    const qs = exam ? `?exam=${encodeURIComponent(exam)}` : '';
    return apiRequest<{ items: MentorSuggestion[] }>(
      `/ai/mentor/suggestions${qs}`,
      { token },
    );
  },

  chat(
    input: { message: string; courseId?: string; examGoals?: string[] },
    token: string,
  ) {
    return apiRequest<AiChatReply>('/ai/mentor/chat', {
      method: 'POST',
      token,
      body: input,
    });
  },
};
