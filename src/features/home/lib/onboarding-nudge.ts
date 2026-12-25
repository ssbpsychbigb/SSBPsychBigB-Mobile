/**
 * Three-day snooze for the My Space onboarding reminder.
 */

import { StorageKeys } from '@/shared/constants/storage-keys';
import { storage } from '@/shared/storage/mmkv';

const SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;

function snoozeKey(userId: string): string {
  return `${StorageKeys.ONBOARDING_NUDGE}.${userId}`;
}

export function isOnboardingNudgeSnoozed(userId: string): boolean {
  const until = storage.getNumber(snoozeKey(userId)) ?? 0;
  return until > Date.now();
}

export function snoozeOnboardingNudge(userId: string): void {
  storage.setNumber(snoozeKey(userId), Date.now() + SNOOZE_MS);
}
