/**
 * App-portal post-auth routing helpers (mobile parity with web auth-routing).
 */

import type {
  AuthUser,
  EducatorProfileSummary,
} from '@/features/auth/types/auth.types';
import {
  isOnboardingComplete,
  isServerOnboardingDone,
} from '@/features/auth/lib/onboarding-storage';

const BLOCKED_STATUSES = new Set(['suspended', 'banned', 'deleted']);

/**
 * Institute collab statuses where the educator may stay in institute context.
 * Matches backend ENTERABLE_COLLAB_STATUSES (leave/resign pending still "inside").
 */
const ENTERABLE_INSTITUTE_PROFILE_STATUSES = new Set([
  'active',
  'leave_pending',
  'on_leave',
  'resign_pending',
  'notice_period',
]);

/** Root stack destinations after session is known. */
export type PostAuthDestination =
  | 'auth'
  | 'underReview'
  | 'applicationRejected'
  | 'restricted'
  | 'onboarding'
  | 'app';

/**
 * True when the account must not use the app portal.
 */
export function isAppAccountBlocked(
  user: AuthUser | null | undefined,
): boolean {
  if (!user) {
    return false;
  }

  return BLOCKED_STATUSES.has(user.accountStatus);
}

/**
 * Active institute EducatorProfile for a freelancer (collab context).
 * Includes leave/resign/notice states — still entered, not ended.
 */
export function getActiveInstituteProfile(
  user: AuthUser | null | undefined,
) {
  if (!user) {
    return null;
  }

  if (
    user.activeProfile?.type === 'institute' &&
    ENTERABLE_INSTITUTE_PROFILE_STATUSES.has(user.activeProfile.status)
  ) {
    return user.activeProfile;
  }

  // * Switch responses can omit the nested activeProfile for a moment.
  // * Fall back to the matching enterable membership by activeProfileId.
  if (!user.activeProfile && user.activeProfileId && user.profiles?.length) {
    return (
      user.profiles.find(
        (row) =>
          row.id === user.activeProfileId &&
          row.type === 'institute' &&
          ENTERABLE_INSTITUTE_PROFILE_STATUSES.has(row.status),
      ) || null
    );
  }

  return null;
}

/**
 * Institute educator profiles the user can still enter.
 */
export function listEnterableInstituteProfiles(
  user: AuthUser | null | undefined,
): EducatorProfileSummary[] {
  if (!user?.profiles?.length) {
    return [];
  }

  return user.profiles.filter(
    (row) =>
      row.type === 'institute' &&
      Boolean(row.instituteId) &&
      ENTERABLE_INSTITUTE_PROFILE_STATUSES.has(row.status),
  );
}

/**
 * Personal home profile id — learner personal or educator freelancer brand.
 */
export function getPersonalHomeProfileId(
  user: AuthUser | null | undefined,
): string | null {
  if (!user?.profiles?.length) {
    return null;
  }

  return (
    user.profiles.find(
      (row) => row.type === 'personal' && row.status === 'active',
    )?.id ||
    user.profiles.find(
      (row) => row.type === 'freelancer' && row.status === 'active',
    )?.id ||
    null
  );
}

export type WorkspaceKind = 'personal' | 'institute';

export type WorkspaceIdentity = {
  kind: WorkspaceKind;
  name: string;
  photoPath?: string;
  subtitle: string;
};

export type WorkspaceOption = {
  id: string;
  kind: WorkspaceKind;
  label: string;
  detail: string;
  photoPath?: string;
  active: boolean;
};

export type WorkspaceDestination = 'institute' | 'educator' | 'feed';

/**
 * Staff role line for an institute membership.
 */
export function instituteStaffRoleLabel(
  profile: Pick<EducatorProfileSummary, 'customRoleName' | 'staffRole'>,
): string {
  const custom = profile.customRoleName?.trim();
  if (custom) {
    return custom;
  }
  if (profile.staffRole === 'institute_admin') {
    return 'Institute Admin';
  }
  if (profile.staffRole === 'educator') {
    return 'Educator';
  }
  return 'Team member';
}

/**
 * Name + avatar for the chrome of the *active* workspace (no mixing).
 */
export function resolveWorkspaceIdentity(
  user: AuthUser | null | undefined,
): WorkspaceIdentity {
  if (!user) {
    return { kind: 'personal', name: 'Account', subtitle: '' };
  }

  if (isInstituteOwnerUser(user)) {
    return {
      kind: 'institute',
      name: user.instituteName?.trim() || user.fullName?.trim() || 'Institute',
      photoPath: user.instituteLogoPath || user.profilePhotoPath,
      subtitle: user.username ? `@${user.username}` : 'Institute workspace',
    };
  }

  const inst = getActiveInstituteProfile(user);
  if (inst) {
    return {
      kind: 'institute',
      name:
        inst.instituteName?.trim() ||
        user.instituteName?.trim() ||
        user.fullName?.trim() ||
        'Institute',
      photoPath: inst.instituteLogoPath || user.instituteLogoPath,
      subtitle: 'Institute workspace',
    };
  }

  return {
    kind: 'personal',
    name: user.fullName?.trim() || 'Account',
    photoPath: user.profilePhotoPath || user.officerPhotoPath,
    subtitle: user.username ? `@${user.username}` : 'Personal workspace',
  };
}

/**
 * Switchable workspaces for accounts with a personal profile + institute collabs.
 * Hidden in the UI when fewer than two rows.
 */
export function listWorkspaces(
  user: AuthUser | null | undefined,
): WorkspaceOption[] {
  if (!user) {
    return [];
  }

  const activeInstitute = getActiveInstituteProfile(user);
  const activeId = user.activeProfileId || '';
  const personalId = getPersonalHomeProfileId(user);
  const rows: WorkspaceOption[] = [];

  if (personalId) {
    rows.push({
      id: personalId,
      kind: 'personal',
      label: user.fullName?.trim() || 'You',
      detail:
        user.role === 'educator'
          ? 'Personal educator workspace'
          : 'Personal workspace',
      photoPath: user.profilePhotoPath || user.officerPhotoPath,
      active: !activeInstitute,
    });
  }

  for (const inst of listEnterableInstituteProfiles(user)) {
    const role = instituteStaffRoleLabel(inst);
    rows.push({
      id: inst.id,
      kind: 'institute',
      label: inst.instituteName?.trim() || 'Institute',
      detail:
        inst.customRoleName?.trim()
          ? `${inst.customRoleName.trim()} workspace`
          : inst.staffRole === 'institute_admin'
            ? 'Admin workspace'
            : `${role} workspace`,
      photoPath: inst.instituteLogoPath,
      active: activeId === inst.id,
    });
  }

  return rows;
}

/**
 * Where to send the user after a profile/workspace switch.
 * Institute context opens institute home. Personal opens the feed, or the
 * educator home for a freelancer brand — matching web destinations.
 */
export function getWorkspaceDestination(
  user: AuthUser | null | undefined,
): WorkspaceDestination {
  if (!user) {
    return 'feed';
  }

  if (
    getActiveInstituteProfile(user) ||
    isInstituteOwnerUser(user) ||
    (user.role === 'educator' && Boolean(user.instituteId))
  ) {
    return 'institute';
  }

  if (isFreelancerEducator(user)) {
    return 'educator';
  }

  return 'feed';
}

/**
 * True when the account should see Your profiles: a hire invite or a live
 * institute staff profile beside the personal identity.
 */
export function hasProfilesDesk(user: AuthUser | null | undefined): boolean {
  if (!user) {
    return false;
  }

  const profiles = user.profiles || [];
  const hasInvite = profiles.some(
    (row) => row.type === 'institute' && row.status === 'invited',
  );
  const hasLiveInstitute = profiles.some(
    (row) =>
      row.type === 'institute' &&
      row.status !== 'invited' &&
      row.status !== 'deleted' &&
      row.status !== 'ended',
  );

  return hasInvite || hasLiveInstitute || listWorkspaces(user).length >= 2;
}

/**
 * Freelancer brand profile id — used to leave institute context.
 */
export function getFreelancerProfileId(
  user: AuthUser | null | undefined,
): string | null {
  if (!user?.profiles?.length) {
    return null;
  }

  return (
    user.profiles.find(
      (row) => row.type === 'freelancer' && row.status === 'active',
    )?.id || null
  );
}

/**
 * True when a freelancer educator is currently working inside an institute.
 */
export function isEducatorInInstituteContext(
  user: AuthUser | null | undefined,
): boolean {
  return Boolean(getActiveInstituteProfile(user) && getFreelancerProfileId(user));
}

/**
 * True when the signed-in user owns / admins the institute ops panel.
 * Freelancer educators in collab context are NOT owners.
 */
export function isInstituteOwnerUser(
  user: AuthUser | null | undefined,
): boolean {
  if (!user) {
    return false;
  }

  return user.role === 'institute' || user.role === 'institute_admin';
}

/**
 * True when the user belongs to the institute ops surface.
 */
export function isInstitutePanelUser(
  user: AuthUser | null | undefined,
): boolean {
  if (!user) {
    return false;
  }

  if (isInstituteOwnerUser(user)) {
    return true;
  }

  if (user.role === 'educator' && user.instituteId) {
    return true;
  }

  return Boolean(getActiveInstituteProfile(user));
}

/**
 * Approved freelancer (personal brand) — no legacy faculty instituteId.
 */
export function isFreelancerEducator(
  user: AuthUser | null | undefined,
): boolean {
  if (!user || user.role !== 'educator' || user.instituteId) {
    return false;
  }

  return user.accountStatus === 'active';
}

/**
 * Learner / aspirant consumer of the app portal.
 */
export function isLearnerUser(user: AuthUser | null | undefined): boolean {
  if (!user) {
    return false;
  }

  return user.role === 'user' || user.role === 'aspirant';
}

/**
 * True when rejected applicants may open the resubmit flow.
 */
export function canResubmitApplication(
  user: AuthUser | null | undefined,
): boolean {
  if (!user || user.accountStatus !== 'rejected') {
    return false;
  }

  return (
    user.role === 'institute' ||
    user.role === 'defence_officer' ||
    user.role === 'educator'
  );
}

/**
 * Active aspirants need guided onboarding once after first login.
 * Prefers server `onboarding.status`; falls back to local MMKV for older installs.
 */
export function needsAspirantOnboarding(
  user: AuthUser | null | undefined,
): boolean {
  if (!user || user.role !== 'aspirant' || user.accountStatus !== 'active') {
    return false;
  }

  if (isServerOnboardingDone(user)) {
    return false;
  }

  // * Older clients finished only on-device — keep them in the app.
  if (isOnboardingComplete(user.id)) {
    return false;
  }

  return true;
}

/**
 * Landing destination after a successful app OTP / session refresh.
 */
export function getPostAuthDestination(
  user: AuthUser | null | undefined,
): PostAuthDestination {
  if (!user) {
    return 'auth';
  }

  if (isAppAccountBlocked(user)) {
    return 'auth';
  }

  if (user.accountStatus === 'pending_verification') {
    return 'underReview';
  }

  if (user.accountStatus === 'rejected') {
    return 'applicationRejected';
  }

  if (user.accountStatus === 'restricted') {
    return 'restricted';
  }

  if (needsAspirantOnboarding(user)) {
    return 'onboarding';
  }

  return 'app';
}
