/**
 * Institute panel RBAC — permissions follow the active workspace.
 */

import type { AuthUser } from '@/features/auth/types/auth.types';
import { getActiveInstituteProfile } from '@/features/auth/lib/auth-routing';

export const INSTITUTE_PERM = {
  FACULTY_ADD: 'institute.faculty_add',
  FACULTY_REMOVE: 'institute.faculty_remove',
  TEAM_MANAGE: 'institute.team_manage',
  ROLES_ASSIGN: 'institute.roles_assign',
  COURSE_CREATE: 'course.create',
  COURSE_EDIT: 'course.edit',
  COURSE_PUBLISH: 'course.publish',
  COURSE_DELETE: 'course.delete',
} as const;

/**
 * Permissions on the signed-in account, plus the active institute profile.
 */
export function institutePermissionList(
  user: AuthUser | null | undefined,
): string[] {
  if (!user) {
    return [];
  }
  const profile = getActiveInstituteProfile(user);
  const merged = new Set<string>([
    ...(user.permissions || []),
    ...(profile?.permissions || []),
  ]);
  return [...merged];
}

/**
 * Institute owners hold the full catalog.
 */
export function hasInstitutePermission(
  user: AuthUser | null | undefined,
  permission: string,
): boolean {
  if (!user) {
    return false;
  }
  if (user.role === 'institute') {
    return true;
  }
  return institutePermissionList(user).includes(permission);
}

/**
 * Owner, institute admin, or staff with an ops permission sees the desk.
 * Personal educator course rights must not open this desk.
 */
export function showsInstituteOpsDesk(
  user: AuthUser | null | undefined,
): boolean {
  if (!user) {
    return false;
  }
  if (user.role === 'institute' || user.role === 'institute_admin') {
    return true;
  }
  const profile = getActiveInstituteProfile(user);
  if (!profile) {
    return false;
  }
  if (profile.staffRole === 'institute_admin') {
    return true;
  }
  return (
    hasInstitutePermission(user, INSTITUTE_PERM.TEAM_MANAGE) ||
    hasInstitutePermission(user, INSTITUTE_PERM.FACULTY_ADD) ||
    hasInstitutePermission(user, INSTITUTE_PERM.ROLES_ASSIGN) ||
    hasInstitutePermission(user, INSTITUTE_PERM.COURSE_PUBLISH) ||
    hasInstitutePermission(user, INSTITUTE_PERM.COURSE_EDIT)
  );
}

export function canHireFaculty(user: AuthUser | null | undefined): boolean {
  return (
    hasInstitutePermission(user, INSTITUTE_PERM.FACULTY_ADD) ||
    hasInstitutePermission(user, INSTITUTE_PERM.TEAM_MANAGE)
  );
}

export function canManageInstituteSettings(
  user: AuthUser | null | undefined,
): boolean {
  if (user?.role === 'institute') {
    return true;
  }
  return (
    hasInstitutePermission(user, INSTITUTE_PERM.ROLES_ASSIGN) ||
    hasInstitutePermission(user, INSTITUTE_PERM.TEAM_MANAGE)
  );
}

export function canViewInstituteRevenue(
  user: AuthUser | null | undefined,
): boolean {
  if (!user) {
    return false;
  }
  if (user.role === 'institute' || user.role === 'institute_admin') {
    return true;
  }
  return (
    hasInstitutePermission(user, INSTITUTE_PERM.COURSE_PUBLISH) ||
    hasInstitutePermission(user, INSTITUTE_PERM.COURSE_EDIT) ||
    hasInstitutePermission(user, INSTITUTE_PERM.TEAM_MANAGE)
  );
}

export function canViewInstituteCourses(
  user: AuthUser | null | undefined,
): boolean {
  if (!user) {
    return false;
  }
  if (user.role === 'institute' || user.role === 'institute_admin') {
    return true;
  }
  return (
    hasInstitutePermission(user, INSTITUTE_PERM.COURSE_CREATE) ||
    hasInstitutePermission(user, INSTITUTE_PERM.COURSE_EDIT) ||
    hasInstitutePermission(user, INSTITUTE_PERM.COURSE_PUBLISH) ||
    hasInstitutePermission(user, INSTITUTE_PERM.TEAM_MANAGE)
  );
}
