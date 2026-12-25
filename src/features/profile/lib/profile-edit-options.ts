/**
 * Edit-profile option lists — aligned with web profile.types.
 */

import type { PrivacyLevel } from '@/features/profile/types/profile.types';

export const PRIVACY_OPTIONS: Array<{ value: PrivacyLevel; label: string }> = [
  { value: 'public', label: 'Public' },
  { value: 'followers', label: 'Followers' },
  { value: 'only_me', label: 'Only me' },
];

export const PREPARATION_STAGE_OPTIONS = [
  { value: '', label: 'Select stage' },
  { value: 'exploring', label: 'Exploring' },
  { value: 'written_prep', label: 'Written preparation' },
  { value: 'ssb_prep', label: 'SSB preparation' },
  { value: 'ssb_attended', label: 'SSB attended' },
  { value: 'conference_out', label: 'Conference out' },
  { value: 'recommended', label: 'Recommended' },
  { value: 'medical', label: 'Medical' },
  { value: 'joining', label: 'Joining' },
  { value: 'officer', label: 'Serving officer' },
  { value: 'mentor', label: 'Mentor' },
] as const;

export const SERVICE_OPTIONS = [
  { value: '', label: 'Select service' },
  { value: 'army', label: 'Army' },
  { value: 'navy', label: 'Navy' },
  { value: 'air_force', label: 'Air Force' },
  { value: 'multiple', label: 'Multiple services' },
  { value: 'coast_guard', label: 'Coast Guard' },
  { value: 'undecided', label: 'Undecided' },
] as const;
