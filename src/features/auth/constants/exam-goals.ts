/**
 * Shared subject / category taxonomy.
 * Used by signup, onboarding, educator profile, catalogue filters, and clubs.
 * Defence exams are one domain, not the whole catalogue.
 */

export const GENERAL_CATEGORY_OPTIONS = [
  { value: 'academics', label: 'Academics' },
  { value: 'languages', label: 'Languages' },
  { value: 'tech', label: 'Technology' },
  { value: 'design', label: 'Design' },
  { value: 'film', label: 'Film & media' },
  { value: 'business', label: 'Business' },
  { value: 'other', label: 'Other / Exploring' },
] as const;

export const DEFENCE_CATEGORY_OPTIONS = [
  { value: 'nda', label: 'NDA' },
  { value: 'cds', label: 'CDS' },
  { value: 'afcat', label: 'AFCAT' },
  { value: 'ssb', label: 'SSB Interview' },
  { value: 'capf', label: 'CAPF' },
  { value: 'agniveer', label: 'Agniveer' },
  { value: 'inet', label: 'INET' },
] as const;

export const EXAM_GOAL_OPTIONS = [
  ...GENERAL_CATEGORY_OPTIONS,
  ...DEFENCE_CATEGORY_OPTIONS,
] as const;

export type ExamGoalValue = (typeof EXAM_GOAL_OPTIONS)[number]['value'];

export const DEFENCE_EXAM_VALUES = new Set<string>(
  DEFENCE_CATEGORY_OPTIONS.map((opt) => opt.value),
);

export const ENTRY_LEVEL_OPTIONS = [
  { value: 'class_12', label: '10+2 / NDA' },
  { value: 'graduate', label: 'Graduate' },
  { value: 'ssb', label: 'SSB / interview' },
] as const;

export const COURSE_SERVICE_OPTIONS = [
  { value: 'army', label: 'Army' },
  { value: 'navy', label: 'Navy' },
  { value: 'air_force', label: 'Air Force' },
] as const;

export const COURSE_SUBJECT_OPTIONS = [
  { value: 'mathematics', label: 'Mathematics' },
  { value: 'english', label: 'English' },
  { value: 'gs', label: 'GS / GAT' },
  { value: 'psychology', label: 'Psychology' },
  { value: 'interview', label: 'Interview' },
  { value: 'current_affairs', label: 'Current affairs' },
] as const;

export function isExamGoalValue(value: string): value is ExamGoalValue {
  return EXAM_GOAL_OPTIONS.some((option) => option.value === value);
}

export function hasDefenceCategory(goals: readonly string[]): boolean {
  return goals.some((goal) => DEFENCE_EXAM_VALUES.has(goal));
}

export function isDefenceExam(value?: string | null): boolean {
  return Boolean(value && DEFENCE_EXAM_VALUES.has(value));
}

export function examGoalLabel(value?: string | null): string {
  if (!value) {
    return '';
  }
  return (
    EXAM_GOAL_OPTIONS.find((opt) => opt.value === value)?.label || value
  );
}

/** Home / profile chip copy for the learner's current goal. */
export function learnerGoalChip(value?: string | null): string {
  const label = examGoalLabel(value);
  if (!label) {
    return '';
  }
  return isDefenceExam(value) ? `Preparing for ${label}` : `Learning ${label}`;
}
