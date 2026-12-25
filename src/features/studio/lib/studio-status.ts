/**
 * Studio status labels and publish checklist.
 */

import type {
  StudioCourseRow,
  StudioLesson,
} from '@/features/institute/api/course-studio.api';

export function studioStatusLabel(status: string): string {
  if (status === 'pending_review') return 'In review';
  if (status === 'published') return 'Published';
  if (status === 'unpublished') return 'Unpublished';
  if (status === 'draft') return 'Draft';
  if (status === 'archived') return 'Archived';
  return status.replace(/_/g, ' ');
}

export function studioStatusTone(
  status: string,
): 'brand' | 'secondary' | 'danger' | 'muted' {
  if (status === 'published') return 'brand';
  if (status === 'pending_review') return 'secondary';
  if (status === 'unpublished') return 'danger';
  return 'muted';
}

export function lessonNeedsMedia(lesson: StudioLesson): string | null {
  if (lesson.lessonType === 'video' && !lesson.videoPath) {
    return 'Needs an uploaded MP4 or WEBM';
  }
  if (lesson.lessonType === 'pdf' && !(lesson.resourcePaths || []).length) {
    return 'Needs a PDF';
  }
  if (lesson.lessonType === 'text' && !String(lesson.bodyHtml || '').trim()) {
    return 'Needs reading content';
  }
  if (lesson.lessonType === 'live_link' && !String(lesson.videoUrl || '').trim()) {
    return 'Needs a Meet or Zoom link';
  }
  if (lesson.lessonType === 'quiz' && !(lesson.quiz?.questions || []).length) {
    return 'Needs at least one quiz question';
  }
  return null;
}

/**
 * Same publish checklist the web studio shows before submit.
 */
export function collectStudioPublishIssues(course: StudioCourseRow): string[] {
  const issues: string[] = [];
  if (String(course.title || '').trim().length < 8) {
    issues.push('Title must be at least 8 characters');
  }
  if (String(course.description || '').trim().length < 40) {
    issues.push('Description must be at least 40 characters');
  }
  if (!(course.examGoals || []).length) {
    issues.push('Select at least one category');
  }
  const price = Number(course.price || 0);
  if (price > 0 && price < 99) {
    issues.push('Paid courses must be at least ₹99');
  }
  const sections = course.sections || [];
  if (!sections.length) {
    issues.push('Add at least one section');
  }
  const lessons = sections.flatMap((section) => section.lessons || []);
  if (!lessons.length) {
    issues.push('Add at least one lesson');
  }
  if (!String(course.coverPath || '').trim()) {
    issues.push('Upload a cover picture');
  }
  for (const lesson of lessons) {
    const need = lessonNeedsMedia(lesson);
    if (need) {
      issues.push(`“${lesson.title}” — ${need}`);
    }
  }
  return issues;
}

export function studioInstituteId(course: StudioCourseRow): string | null {
  return course.instituteId || course.institute?.id || null;
}

/**
 * Institute courses stay in review unless the owner turned approval off.
 * A policy response without an institute id still counts as approval on.
 */
export function studioNeedsInstituteReview(
  course: StudioCourseRow,
  policy?: { requireCoursePublishApproval?: boolean; canEditPolicy?: boolean; canModerate?: boolean } | null,
): boolean {
  if (!studioInstituteId(course)) {
    return false;
  }
  if (!policy) {
    return true;
  }
  if (policy.canEditPolicy || policy.canModerate) {
    return policy.requireCoursePublishApproval !== false;
  }
  return true;
}

export function isStudioReadOnly(status: string): boolean {
  return status === 'pending_review';
}

export function isStudioLive(status: string): boolean {
  return status === 'published' || status === 'unpublished';
}
