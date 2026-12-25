/**
 * Public registration join paths for mobile auth.
 */

import { FEATURE_FLAGS } from '@/shared/constants';

const BASE_REGISTER_JOIN_TYPES = [
  {
    value: 'aspirant',
    title: 'Student',
    shortTitle: 'Student',
    description: 'Learn from institutes and educators across any subject.',
  },
  {
    value: 'institute',
    title: 'Institute',
    shortTitle: 'Institute',
    description: 'Register your academy or organisation on BIGB.',
  },
  {
    value: 'defence_officer',
    title: 'Mentor',
    shortTitle: 'Mentor',
    description: 'Apply as a verified mentor. Defence background is optional.',
  },
  {
    value: 'educator',
    title: 'Educator (Freelancer)',
    shortTitle: 'Educator',
    description: 'Teach independently with your personal brand.',
  },
] as const;

export type RegisterJoinType = (typeof BASE_REGISTER_JOIN_TYPES)[number]['value'];

export const REGISTER_JOIN_TYPES = BASE_REGISTER_JOIN_TYPES.filter((option) => {
  if (option.value === 'educator') {
    return FEATURE_FLAGS.educatorFreelancerRegister;
  }

  return true;
});
