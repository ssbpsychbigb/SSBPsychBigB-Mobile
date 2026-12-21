/**
 * Defence AI mentor — `/ai/status`, `/ai/mentor/chat`.
 */

import { apiRequest } from '@/shared/api';
import type { AiChatReply, AiStatus } from '@/features/ai/types/ai.types';

export const aiApi = {
  status(token?: string | null) {
    return apiRequest<AiStatus>('/ai/status', { token });
  },

  chat(
    input: { message: string; courseId?: string },
    token: string,
  ) {
    return apiRequest<AiChatReply>('/ai/mentor/chat', {
      method: 'POST',
      token,
      body: input,
    });
  },
};
