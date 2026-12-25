/**
 * Authenticated home — role-aware surfaces.
 */

import {
  getActiveInstituteProfile,
  isFreelancerEducator,
  isInstituteOwnerUser,
  useAuthStore,
} from '@/features/auth';
import type { AuthUser } from '@/features/auth/types/auth.types';
import { AspirantHomeScreen } from '@/features/home/screens/AspirantHomeScreen';
import { InstituteHomeScreen } from '@/features/institute/screens/InstituteHomeScreen';
import { showsInstituteOpsDesk } from '@/features/institute/lib/institute-rbac';
import {
  EducatorHomeScreen,
  EducatorInstituteHomeScreen,
} from '@/features/educator';

/**
 * True when Workspace opens the student My Space desk, not an ops home.
 */
export function showsStudentMySpace(user: AuthUser | null | undefined): boolean {
  if (isInstituteOwnerUser(user)) {
    return false;
  }
  if (getActiveInstituteProfile(user)) {
    return false;
  }
  if (isFreelancerEducator(user)) {
    return false;
  }
  if (user?.role === 'educator' && user.instituteId) {
    return false;
  }
  return true;
}

/**
 * Picks the correct Phase 2 home surface for the signed-in role.
 */
export function HomeScreen() {
  const user = useAuthStore((state) => state.user);

  if (!showsStudentMySpace(user)) {
    if (isInstituteOwnerUser(user) || showsInstituteOpsDesk(user)) {
      return <InstituteHomeScreen />;
    }
    if (
      getActiveInstituteProfile(user) ||
      (user?.role === 'educator' && user.instituteId)
    ) {
      return <EducatorInstituteHomeScreen />;
    }
    return <EducatorHomeScreen />;
  }

  return <AspirantHomeScreen />;
}
