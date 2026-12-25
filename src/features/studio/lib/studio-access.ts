/**
 * Who may open the phone course studio. Students never see create.
 */

import { getActiveInstituteProfile } from '@/features/auth/lib/auth-routing';
import type { AuthUser } from '@/features/auth/types/auth.types';
import {
  hasInstitutePermission,
  INSTITUTE_PERM,
} from '@/features/institute/lib/institute-rbac';

const CREATOR_ROLES = new Set(['educator', 'institute', 'institute_admin']);

/**
 * Educator, institute owner, and institute admin can open the studio list.
 */
export function canOpenCourseStudio(
  user: AuthUser | null | undefined,
): boolean {
  return CREATOR_ROLES.has(String(user?.role || ''));
}

/**
 * Institute listing needs course.create. Personal listing stays with the educator.
 */
export function canCreateInstituteCourse(
  user: AuthUser | null | undefined,
): boolean {
  if (!user) {
    return false;
  }
  if (user.role === 'institute') {
    return true;
  }
  const linked = Boolean(
    user.instituteId ||
      getActiveInstituteProfile(user)?.instituteId ||
      (user.profiles || []).some(
        (row) => row.type === 'institute' && row.status === 'active',
      ),
  );
  if (!linked && user.role === 'educator') {
    return false;
  }
  return hasInstitutePermission(user, INSTITUTE_PERM.COURSE_CREATE);
}

/**
 * Create is shown to educators and to institute staff who may create.
 */
export function canCreateStudioCourse(
  user: AuthUser | null | undefined,
): boolean {
  if (!canOpenCourseStudio(user) || !user) {
    return false;
  }
  if (user.role === 'educator' && !user.instituteId) {
    return true;
  }
  if (user.role === 'institute') {
    return true;
  }
  return canCreateInstituteCourse(user) || user.role === 'educator';
}

/**
 * Linked educators choose Personal or Institute. Default is Institute.
 */
export function canChoosePublishAs(
  user: AuthUser | null | undefined,
): boolean {
  if (!user || user.role !== 'educator') {
    return false;
  }
  return Boolean(
    user.instituteId ||
      getActiveInstituteProfile(user) ||
      (user.profiles || []).some(
        (row) => row.type === 'institute' && row.status === 'active',
      ),
  );
}

/**
 * Institute reviewers can accept or reject a course waiting in review.
 */
export function canReviewStudioCourse(
  user: AuthUser | null | undefined,
): boolean {
  if (!user) {
    return false;
  }
  if (user.role === 'institute' || user.role === 'institute_admin') {
    return true;
  }
  return hasInstitutePermission(user, INSTITUTE_PERM.COURSE_PUBLISH);
}
