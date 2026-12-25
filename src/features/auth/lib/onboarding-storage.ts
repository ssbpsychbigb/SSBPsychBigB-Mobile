/**
 * Local onboarding cache + helpers.
 * Server `/onboarding/*` is the source of truth; MMKV is offline fallback.
 */

import { StorageKeys } from '@/shared/constants/storage-keys';
import { storage } from '@/shared/storage/mmkv';
import type { ExamGoalValue } from '@/features/auth/constants/exam-goals';
import type { AuthUser } from '@/features/auth/types/auth.types';

export type PrepStage =
  | 'exploring'
  | 'written_prep'
  | 'ssb_prep'
  | 'conference_out'
  | 'recommended'
  | 'medical'
  | 'joining'
  | 'officer';

export type OnboardingProfile = {
  userId: string;
  examGoal: ExamGoalValue | '';
  instituteCode: string;
  skippedInstituteCode: boolean;
  attemptDate: string;
  prepStage: PrepStage | '';
  preferredService: string;
  defenceGoal: string;
  completedAt: string;
};

function profileKey(userId: string): string {
  return `${StorageKeys.ONBOARDING_COMPLETE}.${userId}`;
}

/**
 * True when this aspirant finished mobile onboarding locally.
 */
export function isOnboardingComplete(userId: string | undefined): boolean {
  if (!userId) {
    return false;
  }

  return storage.getBoolean(profileKey(userId)) === true;
}

/**
 * Server says completed / skipped — treat as done even on a new phone.
 */
export function isServerOnboardingDone(
  user: AuthUser | null | undefined,
): boolean {
  const status = user?.onboarding?.status;
  return status === 'completed' || status === 'skipped';
}

/**
 * Reads saved onboarding answers (if any).
 */
export function getOnboardingProfile(
  userId: string,
): OnboardingProfile | null {
  const raw = storage.getString(`${profileKey(userId)}.data`);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as OnboardingProfile;
  } catch {
    return null;
  }
}

/**
 * Persists onboarding answers and marks the user complete locally.
 */
export function completeOnboarding(profile: OnboardingProfile): void {
  storage.setString(`${profileKey(profile.userId)}.data`, JSON.stringify(profile));
  storage.setBoolean(profileKey(profile.userId), true);
}

/**
 * Clears onboarding flag (used on logout for clean re-test, optional).
 */
export function clearOnboarding(userId: string | undefined): void {
  if (!userId) {
    return;
  }

  storage.remove(profileKey(userId));
  storage.remove(`${profileKey(userId)}.data`);
}

/** Infer preferred service from a primary exam. */
export function serviceFromExam(exam: string): string {
  if (exam === 'afcat') return 'air_force';
  if (exam === 'inet' || exam === 'coast_guard') return 'navy';
  if (exam === 'nda' || exam === 'cds' || exam === 'ssb' || exam === 'agniveer') {
    return 'army';
  }
  return 'multiple';
}

/** Infer a defence goal from preferred service. */
export function defenceGoalFromService(service: string): string {
  if (service === 'army') return 'army_officer';
  if (service === 'navy') return 'navy_officer';
  if (service === 'air_force') return 'air_force_officer';
  if (service === 'multiple') return 'multiple';
  return 'exploring';
}
