/**
 * Catalogue filter options for the Learn hub sheet.
 */

import {
  COURSE_SERVICE_OPTIONS,
  COURSE_SUBJECT_OPTIONS,
  DEFENCE_CATEGORY_OPTIONS,
  ENTRY_LEVEL_OPTIONS,
  GENERAL_CATEGORY_OPTIONS,
  hasDefenceCategory,
} from '@/features/auth/constants/exam-goals';
import type { CourseListFilters } from '@/features/learn/types/course.types';

export type LearnFilterDraft = {
  price: CourseListFilters['price'];
  examGoal: string;
  difficulty: CourseListFilters['difficulty'];
  sort: NonNullable<CourseListFilters['sort']>;
  entryLevel: string;
  service: string;
  subject: string;
};

export const LEARN_SORT_OPTIONS: { id: LearnFilterDraft['sort']; label: string }[] =
  [
    { id: 'popular', label: 'Most popular' },
    { id: 'latest', label: 'Newest' },
    { id: 'rated', label: 'Highest rated' },
  ];

export const LEARN_PRICE_OPTIONS: {
  id: CourseListFilters['price'];
  label: string;
}[] = [
  { id: 'all', label: 'Any price' },
  { id: 'free', label: 'Free' },
  { id: 'paid', label: 'Paid' },
];

export const LEARN_CATEGORY_OPTIONS = [
  { id: '', label: 'All categories' },
  ...GENERAL_CATEGORY_OPTIONS.map((item) => ({
    id: item.value,
    label: item.label,
  })),
] as const;

export const LEARN_DEFENCE_OPTIONS = [
  { id: '', label: 'Any defence exam' },
  ...DEFENCE_CATEGORY_OPTIONS.map((item) => ({
    id: item.value,
    label: item.label,
  })),
] as const;

export const LEARN_LEVEL_OPTIONS: {
  id: CourseListFilters['difficulty'];
  label: string;
}[] = [
  { id: 'all', label: 'Any level' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
];

export const LEARN_ENTRY_OPTIONS = [
  { id: '', label: 'Any entry' },
  ...ENTRY_LEVEL_OPTIONS.map((item) => ({
    id: item.value,
    label: item.label,
  })),
] as const;

export const LEARN_SERVICE_OPTIONS = [
  { id: '', label: 'Any service' },
  ...COURSE_SERVICE_OPTIONS.map((item) => ({
    id: item.value,
    label: item.label,
  })),
] as const;

export const LEARN_SUBJECT_OPTIONS = [
  { id: '', label: 'Any subject' },
  ...COURSE_SUBJECT_OPTIONS.map((item) => ({
    id: item.value,
    label: item.label,
  })),
] as const;

export const DEFAULT_LEARN_FILTERS: LearnFilterDraft = {
  price: 'all',
  examGoal: '',
  difficulty: 'all',
  sort: 'popular',
  entryLevel: '',
  service: '',
  subject: '',
};

export function isDefenceLearnFilter(examGoal: string): boolean {
  return hasDefenceCategory(examGoal ? [examGoal] : []);
}

/** Drop defence-only facets when the category is general. */
export function normalizeLearnFilters(draft: LearnFilterDraft): LearnFilterDraft {
  if (isDefenceLearnFilter(draft.examGoal)) {
    return draft;
  }
  return {
    ...draft,
    entryLevel: '',
    service: '',
    subject: '',
  };
}

export function countActiveLearnFilters(draft: LearnFilterDraft): number {
  const next = normalizeLearnFilters(draft);
  let n = 0;
  if (next.price && next.price !== 'all') n += 1;
  if (next.examGoal) n += 1;
  if (next.difficulty && next.difficulty !== 'all') n += 1;
  if (next.sort && next.sort !== 'popular') n += 1;
  if (next.entryLevel) n += 1;
  if (next.service) n += 1;
  if (next.subject) n += 1;
  return n;
}

export function learnSortLabel(sort: LearnFilterDraft['sort']): string {
  return LEARN_SORT_OPTIONS.find((item) => item.id === sort)?.label ?? 'Sort';
}
