/**
 * TanStack Query hooks for the defence AI mentor.
 */

import { useMutation, useQuery } from '@tanstack/react-query';

import { aiApi } from '@/features/ai/api/ai.api';
import { useAuthStore } from '@/features/auth/store/auth.store';

export const aiKeys = {
  status: ['ai', 'status'] as const,
};

export function useAiStatusQuery(enabled = true) {
  const token = useAuthStore((state) => state.accessToken);
  return useQuery({
    queryKey: aiKeys.status,
    queryFn: () => aiApi.status(token),
    enabled,
    staleTime: 60_000,
  });
}

export function useAiMentorChatMutation() {
  const token = useAuthStore((state) => state.accessToken);
  return useMutation({
    mutationFn: (input: { message: string; courseId?: string }) => {
      if (!token) {
        throw new Error('Sign in to ask the mentor.');
      }
      return aiApi.chat(input, token);
    },
  });
}
