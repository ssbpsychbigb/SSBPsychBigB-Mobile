/**
 * Switch educator active profile (institute ↔ freelancer brand).
 */

import { useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { authApi } from '@/features/auth/api/auth.api';
import { useOpenWorkspaceHome } from '@/features/auth/hooks/useOpenWorkspaceHome';
import { authSessionKeys } from '@/features/auth/hooks/useAuthSessionReady';
import {
  getFreelancerProfileId,
  isEducatorInInstituteContext,
} from '@/features/auth/lib/auth-routing';
import { useAuthStore } from '@/features/auth/store/auth.store';
import type { AuthUser } from '@/features/auth/types/auth.types';
import { feedKeys } from '@/features/feed/hooks/useFeedQueries';
import { ApiError } from '@/shared/api/types';
import { showErrorToast, showToast } from '@/shared/ui/toast';

/**
 * Profile switch helpers for freelancer educators in institute context.
 */
export function useSwitchEducatorProfile() {
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const setSession = useAuthStore((state) => state.setSession);
  const setUser = useAuthStore((state) => state.setUser);
  const queryClient = useQueryClient();
  const openWorkspaceHome = useOpenWorkspaceHome();

  const freelancerProfileId = getFreelancerProfileId(user);
  const canSwitchToFreelancer = isEducatorInInstituteContext(user);

  const switchMutation = useMutation({
    mutationFn: (profileId: string) => {
      if (!accessToken) {
        throw new Error('Missing app token');
      }
      return authApi.switchProfile(accessToken, profileId);
    },
    onSuccess: async (session) => {
      setSession(session);
      await queryClient.invalidateQueries({
        queryKey: authSessionKeys.me(accessToken),
      });
      await queryClient.invalidateQueries({ queryKey: feedKeys.all });
    },
  });

  const switchWorkspace = useCallback(
    async (
      profileId: string,
      copy?: { title?: string; description?: string },
      hint?: 'institute' | 'personal',
    ): Promise<AuthUser | null> => {
      try {
        const session = await switchMutation.mutateAsync(profileId);
        let nextUser = session.user;
        if (accessToken) {
          try {
            nextUser = await authApi.me(accessToken);
            setUser(nextUser);
          } catch {
            nextUser = session.user;
          }
        }
        showToast.success(
          copy?.title || 'Workspace switched',
          copy?.description || 'The header now follows this workspace.',
        );
        openWorkspaceHome(nextUser, hint);
        return nextUser;
      } catch (error) {
        showErrorToast(
          error,
          error instanceof ApiError
            ? error.message
            : 'Could not switch workspace.',
          'Switch failed',
        );
        return null;
      }
    },
    [accessToken, openWorkspaceHome, setUser, switchMutation],
  );

  const switchToFreelancer = useCallback(async () => {
    if (!freelancerProfileId) {
      showToast.warning(
        'No freelancer profile',
        'Your personal brand profile is not available.',
      );
      return;
    }

    await switchWorkspace(
      freelancerProfileId,
      {
        title: 'Switched to Freelancer',
        description: 'You are back on your personal brand.',
      },
      'personal',
    );
  }, [freelancerProfileId, switchWorkspace]);

  const switchToInstitute = useCallback(
    async (instituteProfileId: string, instituteName?: string) => {
      await switchWorkspace(
        instituteProfileId,
        {
          title: 'Entered institute',
          description: instituteName
            ? `You are now in ${instituteName}.`
            : 'You are now in institute mode.',
        },
        'institute',
      );
    },
    [switchWorkspace],
  );

  return {
    canSwitchToFreelancer,
    freelancerProfileId,
    isSwitching: switchMutation.isPending,
    switchToFreelancer,
    switchToInstitute,
    switchWorkspace,
  };
}
