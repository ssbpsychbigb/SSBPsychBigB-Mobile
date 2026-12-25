/**
 * After a workspace switch, open the matching home: institute desk, educator
 * home, or the community feed.
 */

import { useCallback } from 'react';

import { rootNavigationRef } from '@/app/navigation/root-navigation';
import {
  getWorkspaceDestination,
  listWorkspaces,
} from '@/features/auth/lib/auth-routing';
import type { AuthUser } from '@/features/auth/types/auth.types';

/**
 * Opens Workspace for institute/educator context, otherwise the Feed tab.
 */
export function useOpenWorkspaceHome() {
  return useCallback(
    (
      user: AuthUser | null | undefined,
      hint?: 'institute' | 'personal',
    ) => {
      if (!rootNavigationRef.isReady() || !user) {
        return;
      }

      const instituteActive = listWorkspaces(user).some(
        (row) => row.kind === 'institute' && row.active,
      );

      let openWorkspace = false;
      if (hint === 'institute') {
        openWorkspace = true;
      } else if (hint === 'personal') {
        openWorkspace = getWorkspaceDestination({
          ...(user as AuthUser),
          activeProfile: null,
          activeProfileId: undefined,
        }) !== 'feed';
      } else {
        openWorkspace =
          instituteActive || getWorkspaceDestination(user) !== 'feed';
      }

      if (!openWorkspace) {
        rootNavigationRef.navigate('App', { screen: 'homepage' });
        return;
      }

      rootNavigationRef.navigate('Workspace');
    },
    [],
  );
}
