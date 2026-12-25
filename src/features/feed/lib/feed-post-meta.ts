/**
 * Labels for poll, question, and achievement posts — same copy as web.
 */

import type {
  AchievementKind,
  FeedAchievement,
  PollDuration,
} from '@/features/feed/types/feed.types';

export const POLL_DURATIONS: PollDuration[] = ['1d', '3d', '7d', '30d', 'never'];

export const POLL_DURATION_LABELS: Record<PollDuration, string> = {
  '1d': '1 day',
  '3d': '3 days',
  '7d': '7 days',
  '30d': '30 days',
  never: 'No end',
};

export const ACHIEVEMENT_KINDS: AchievementKind[] = [
  'screening_in',
  'screening_out',
  'conference_out',
  'recommended',
  'medical',
  'joining',
  'other',
];

export const ACHIEVEMENT_KIND_LABELS: Record<AchievementKind, string> = {
  screening_in: 'Screening In',
  screening_out: 'Screening Out',
  conference_out: 'Conference Out',
  recommended: 'Recommended',
  medical: 'Medical',
  joining: 'Joining',
  other: 'Achievement',
};

export function achievementTone(
  kind: AchievementKind,
): 'success' | 'warning' | 'brand' {
  if (kind === 'screening_out') {
    return 'warning';
  }
  if (kind === 'conference_out' || kind === 'other' || kind === 'medical') {
    return 'brand';
  }
  return 'success';
}

export function formatAchievementDate(value: string | null | undefined): string {
  if (!value) {
    return '';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function pollHasEnded(endsAt: string | null | undefined): boolean {
  if (!endsAt) {
    return false;
  }
  const time = new Date(endsAt).getTime();
  return !Number.isNaN(time) && time < Date.now();
}

export function achievementLine(achievement: FeedAchievement): string {
  const parts = [ACHIEVEMENT_KIND_LABELS[achievement.kind] || 'Achievement'];
  if (achievement.board?.trim()) {
    parts.push(achievement.board.trim());
  }
  const date = formatAchievementDate(achievement.date);
  if (date) {
    parts.push(date);
  }
  return parts.join(' · ');
}
