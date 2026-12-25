/**
 * Mentor welcome copy from the student's saved subjects.
 */

import type { AuthUser } from '@/features/auth/types/auth.types';
import { examGoalDisplay } from '@/features/profile/lib/profile-display';

export function mentorSubjectLabels(user?: AuthUser | null): string[] {
  const raw = [...(user?.examGoals || []), user?.examGoal || '']
    .map((item) => String(item || '').trim())
    .filter(Boolean);
  const labels = raw
    .map((item) => examGoalDisplay(item) || item)
    .filter(Boolean);
  return [...new Set(labels)].slice(0, 3);
}

export function mentorWelcomeLine(user?: AuthUser | null): string {
  const subjects = mentorSubjectLabels(user);
  if (!subjects.length) {
    return 'Ask about the subjects saved on your profile. Clear, practical answers.';
  }
  return `Ask anything about ${subjects.join(', ')} — clear, practical answers.`;
}

export function mentorExamQuery(user?: AuthUser | null): string | undefined {
  const first = user?.examGoals?.[0] || user?.examGoal;
  return first?.trim() || undefined;
}
