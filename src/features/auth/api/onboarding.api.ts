/**
 * Learner onboarding — `/onboarding/*` (same contract as web).
 */

import { apiRequest } from '@/shared/api';
import type { AuthUser } from '@/features/auth/types/auth.types';

export type OnboardingStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'skipped';

export type OnboardingAnswers = {
  defenceGoals: string[];
  examGoals: string[];
  targetEntry: string;
  preparationStage: string;
  preferredService: string;
  attemptDate: string;
  languages: string[];
  interests: string[];
  contentFormats: string[];
  usageFrequency: string;
  recommendationFocus: string[];
};

export type OnboardingState = {
  status: OnboardingStatus;
  step: string;
  answers: OnboardingAnswers;
  missing: Array<keyof OnboardingAnswers>;
};

export const onboardingApi = {
  state(token: string) {
    return apiRequest<OnboardingState>('/onboarding/state', { token });
  },

  complete(
    token: string,
    answers: Partial<OnboardingAnswers>,
    extras?: { instituteCode?: string },
  ) {
    return apiRequest<{ user: AuthUser }>('/onboarding/complete', {
      method: 'POST',
      token,
      body: {
        answers,
        ...(extras?.instituteCode
          ? { instituteCode: extras.instituteCode }
          : {}),
      },
    });
  },

  skip(token: string) {
    return apiRequest<{ user: AuthUser }>('/onboarding/skip', {
      method: 'POST',
      token,
    });
  },

  saveProgress(
    token: string,
    body: { step: string; answers: Partial<OnboardingAnswers> },
  ) {
    return apiRequest<OnboardingState & { user: AuthUser }>(
      '/onboarding/progress',
      { method: 'PATCH', token, body },
    );
  },
};
