/**
 * Your profiles — personal identity, institute staff profiles, and hire invites.
 */

import { useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, Check, X } from 'lucide-react-native';

import {
  authApi,
  instituteStaffRoleLabel,
  useAuthStore,
  useSwitchEducatorProfile,
} from '@/features/auth';
import { authSessionKeys } from '@/features/auth/hooks/useAuthSessionReady';
import { WorkspaceAvatar } from '@/features/auth/components/WorkspaceAvatar';
import type { EducatorProfileSummary } from '@/features/auth/types/auth.types';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import {
  AppText,
  Button,
  ConfirmModal,
  KeyboardSheet,
  SocialStackChrome,
} from '@/shared/ui';
import { ApiError } from '@/shared/api/types';
import { showErrorToast, showToast } from '@/shared/ui/toast';

const ENTERABLE = new Set([
  'active',
  'leave_pending',
  'on_leave',
  'resign_pending',
  'notice_period',
]);

const MIN_DECLINE_REASON = 10;

function statusLabel(status: string): string {
  return status.replace(/_/g, ' ');
}

/**
 * Multi-profile manager matching the web Your profiles page.
 */
export function YourProfilesScreen() {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const stacked = width < 380;
  const queryClient = useQueryClient();
  const accessToken = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const { isSwitching, switchWorkspace } = useSwitchEducatorProfile();

  const [acceptTarget, setAcceptTarget] =
    useState<EducatorProfileSummary | null>(null);
  const [declineTarget, setDeclineTarget] =
    useState<EducatorProfileSummary | null>(null);
  const [declineReason, setDeclineReason] = useState('');
  const [declineError, setDeclineError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingHires = useMemo(
    () =>
      (user?.profiles || []).filter(
        (row) =>
          row.type === 'institute' &&
          row.status === 'invited' &&
          row.joinSource === 'institute_hire',
      ),
    [user?.profiles],
  );

  const personal = useMemo(
    () =>
      (user?.profiles || []).filter(
        (row) => row.type === 'personal' || row.type === 'freelancer',
      ),
    [user?.profiles],
  );

  const institute = useMemo(
    () =>
      (user?.profiles || []).filter(
        (row) =>
          row.type === 'institute' &&
          row.status !== 'invited' &&
          row.status !== 'deleted' &&
          row.status !== 'ended' &&
          row.status !== 'rejected',
      ),
    [user?.profiles],
  );

  const refreshMe = async () => {
    if (!accessToken) {
      return;
    }
    const latest = await authApi.me(accessToken);
    setUser(latest);
    await queryClient.invalidateQueries({
      queryKey: authSessionKeys.me(accessToken),
    });
  };

  const acceptMutation = useMutation({
    mutationFn: (profileId: string) =>
      authApi.acceptHireInvite(accessToken as string, profileId),
  });

  const declineMutation = useMutation({
    mutationFn: (input: { profileId: string; reason: string }) =>
      authApi.declineCollaboration(accessToken as string, input.profileId, {
        reason: input.reason,
      }),
  });

  const busy =
    acceptMutation.isPending || declineMutation.isPending || isSwitching;

  const closeDecline = (force = false) => {
    if (busy && !force) {
      return;
    }
    setDeclineTarget(null);
    setDeclineReason('');
    setDeclineError(null);
  };

  const handleAccept = async () => {
    if (!acceptTarget || !accessToken) {
      return;
    }
    const invite = acceptTarget;
    setBusyId(invite.id);
    try {
      await acceptMutation.mutateAsync(invite.id);
      setAcceptTarget(null);
      await switchWorkspace(
        invite.id,
        {
          title: 'Invite accepted',
          description: `You joined ${invite.instituteName || 'the institute'} as ${instituteStaffRoleLabel(invite)}.`,
        },
        'institute',
      );
    } catch (error) {
      showErrorToast(
        error,
        error instanceof ApiError ? error.message : 'Could not accept invite.',
        'Accept failed',
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDecline = async () => {
    if (!declineTarget || !accessToken) {
      return;
    }
    const reason = declineReason.trim();
    if (reason.length < MIN_DECLINE_REASON) {
      setDeclineError(
        `Enter a reason of at least ${MIN_DECLINE_REASON} characters.`,
      );
      return;
    }
    setBusyId(declineTarget.id);
    try {
      await declineMutation.mutateAsync({
        profileId: declineTarget.id,
        reason,
      });
      closeDecline(true);
      await refreshMe();
      showToast.success(
        'Invite declined',
        'The institute can see your reason with the date and time.',
      );
    } catch (error) {
      showErrorToast(
        error,
        error instanceof ApiError ? error.message : 'Could not decline invite.',
        'Decline failed',
      );
    } finally {
      setBusyId(null);
    }
  };

  const enterProfile = (
    profileId: string,
    label: string,
    hint: 'institute' | 'personal',
  ) => {
    void switchWorkspace(
      profileId,
      {
        title: 'Profile switched',
        description: label,
      },
      hint,
    );
  };

  const empty = personal.length === 0 && institute.length === 0;

  return (
    <>
      <SocialStackChrome
        subtitle="Switch anytime. Permissions follow the active profile."
        subtitleLines={2}
        title="Your profiles">
        <AppText color="secondary" style={styles.lead} variant="caption">
          One BIGB account can hold a personal profile and one or more institute
          staff profiles.
        </AppText>

        {pendingHires.length > 0 ? (
          <View
            style={[
              styles.inviteCard,
              {
                backgroundColor: theme.colors.primaryMuted,
                borderColor: theme.colors.primary,
              },
            ]}>
            <View style={styles.inviteHead}>
              <View
                style={[
                  styles.inviteIcon,
                  { backgroundColor: theme.colors.primary },
                ]}>
                <Building2 color="#FFFFFF" size={ms(16)} strokeWidth={2.2} />
              </View>
              <View style={styles.copy}>
                <AppText variant="label" weight="semibold">
                  Institute invites
                </AppText>
                <AppText color="secondary" variant="caption">
                  Accept adds that staff profile. Your personal profile stays.
                </AppText>
              </View>
            </View>

            {pendingHires.map((invite) => {
              const role = instituteStaffRoleLabel(invite);
              return (
                <View
                  key={invite.id}
                  style={[
                    styles.profileCard,
                    {
                      backgroundColor: theme.colors.background,
                      borderColor: theme.colors.border,
                    },
                  ]}>
                  <View style={styles.rowTop}>
                    <WorkspaceAvatar
                      name={invite.instituteName || 'Institute'}
                      photoPath={invite.instituteLogoPath}
                      size={42}
                    />
                    <View style={styles.copy}>
                      <AppText numberOfLines={2} variant="label" weight="semibold">
                        {invite.instituteName || 'Institute'}
                      </AppText>
                      <AppText color="muted" variant="caption">
                        Wants you on their staff team
                      </AppText>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.rolePill,
                      { backgroundColor: theme.colors.primaryMuted },
                    ]}>
                    <AppText color="brand" variant="caption" weight="semibold">
                      {role}
                    </AppText>
                  </View>
                  <View style={[styles.actions, stacked ? styles.actionsStack : null]}>
                    <View style={[styles.action, stacked ? styles.actionStack : null]}>
                      <Button
                        disabled={busy}
                        fullWidth
                        loading={busyId === invite.id && acceptMutation.isPending}
                        onPress={() => setAcceptTarget(invite)}
                        size="sm">
                        Accept and enter
                      </Button>
                    </View>
                    <View style={[styles.action, stacked ? styles.actionStack : null]}>
                      <Button
                        disabled={busy}
                        fullWidth
                        onPress={() => {
                          setDeclineTarget(invite);
                          setDeclineReason('');
                          setDeclineError(null);
                        }}
                        size="sm"
                        variant="secondary">
                        Decline
                      </Button>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        ) : null}

        <AppText style={styles.section} variant="label" weight="semibold">
          All profiles
        </AppText>

        {empty ? (
          <View
            style={[
              styles.empty,
              {
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface,
              },
            ]}>
            <AppText variant="label" weight="semibold">
              One profile for now
            </AppText>
            <AppText color="secondary" variant="caption">
              Your personal profile is active. When an institute hires you,
              another profile appears here so you can switch.
            </AppText>
          </View>
        ) : null}

        {personal.map((profile) => {
          const isActive = user?.activeProfileId === profile.id;
          const label =
            profile.type === 'freelancer' ? 'Educator brand' : 'Personal profile';
          return (
            <View
              key={profile.id}
              style={[
                styles.profileCard,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: isActive ? theme.colors.primary : theme.colors.border,
                },
              ]}>
              <View style={styles.rowTop}>
                <WorkspaceAvatar
                  name={user?.fullName || label}
                  photoPath={user?.profilePhotoPath || user?.officerPhotoPath}
                  size={42}
                />
                <View style={styles.copy}>
                  <AppText numberOfLines={1} variant="label" weight="semibold">
                    {label}
                  </AppText>
                  <AppText color="muted" numberOfLines={2} variant="caption">
                    Learning home for courses and practice
                    {isActive ? ' · Active now' : ''}
                  </AppText>
                </View>
              </View>
              {!isActive ? (
                <Button
                  disabled={busy}
                  fullWidth
                  onPress={() =>
                    enterProfile(
                      profile.id,
                      'Back on your personal profile.',
                      'personal',
                    )
                  }
                  size="sm"
                  variant="secondary">
                  Switch here
                </Button>
              ) : null}
            </View>
          );
        })}

        {institute.map((profile) => {
          const isActive = user?.activeProfileId === profile.id;
          const canEnter = ENTERABLE.has(profile.status);
          const role = instituteStaffRoleLabel(profile);
          return (
            <View
              key={profile.id}
              style={[
                styles.profileCard,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: isActive ? theme.colors.primary : theme.colors.border,
                },
              ]}>
              <View style={styles.rowTop}>
                <WorkspaceAvatar
                  name={profile.instituteName || 'Institute'}
                  photoPath={profile.instituteLogoPath}
                  size={42}
                />
                <View style={styles.copy}>
                  <AppText numberOfLines={2} variant="label" weight="semibold">
                    {profile.instituteName || 'Institute'}
                  </AppText>
                  <View style={styles.meta}>
                    <View
                      style={[
                        styles.rolePill,
                        { backgroundColor: theme.colors.primaryMuted },
                      ]}>
                      <AppText color="brand" variant="caption" weight="semibold">
                        {role}
                      </AppText>
                    </View>
                    <AppText color="muted" variant="caption">
                      {statusLabel(profile.status)}
                      {isActive ? ' · Active now' : ''}
                    </AppText>
                  </View>
                </View>
              </View>
              {canEnter && !isActive ? (
                <Button
                  disabled={busy}
                  fullWidth
                  onPress={() =>
                    enterProfile(
                      profile.id,
                      `Entered ${profile.instituteName || 'institute'} as ${role}.`,
                      'institute',
                    )
                  }
                  size="sm">
                  Enter institute
                </Button>
              ) : isActive ? (
                <View style={styles.activeRow}>
                  <Check color={theme.colors.primary} size={ms(14)} strokeWidth={2.4} />
                  <AppText color="brand" variant="caption" weight="semibold">
                    Active now
                  </AppText>
                </View>
              ) : null}
            </View>
          );
        })}
      </SocialStackChrome>

      <ConfirmModal
        confirmLabel="Accept and enter"
        isLoading={busy}
        message={
          acceptTarget
            ? `Join ${acceptTarget.instituteName || 'this institute'} as ${instituteStaffRoleLabel(acceptTarget)}. You can switch back to your personal profile anytime.`
            : ''
        }
        onCancel={() => {
          if (!busy) {
            setAcceptTarget(null);
          }
        }}
        onConfirm={() => {
          void handleAccept();
        }}
        title="Accept invite and enter?"
        visible={Boolean(acceptTarget)}
      />

      <KeyboardSheet onRequestClose={closeDecline} visible={Boolean(declineTarget)}>
        <AppText variant="subtitle" weight="bold">
          Decline institute invite?
        </AppText>
        <AppText color="secondary" style={styles.declineLead} variant="caption">
          {declineTarget
            ? `${declineTarget.instituteName || 'The institute'} invited you as ${instituteStaffRoleLabel(declineTarget)}. They will see your reason with the date and time.`
            : ''}
        </AppText>
        <AppText variant="caption" weight="semibold">
          Reason
        </AppText>
        <TextInput
          editable={!busy}
          multiline
          onChangeText={(value) => {
            setDeclineReason(value);
            setDeclineError(null);
          }}
          placeholder="Why are you declining? At least 10 characters."
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.reason,
            {
              color: theme.colors.text,
              borderColor: declineError ? theme.colors.danger : theme.colors.border,
              backgroundColor: theme.colors.surface,
              fontFamily: resolveFontFamily('regular'),
            },
          ]}
          value={declineReason}
        />
        {declineError ? (
          <AppText color="danger" variant="caption">
            {declineError}
          </AppText>
        ) : null}
        <View style={[styles.actions, stacked ? styles.actionsStack : null]}>
          <View style={[styles.action, stacked ? styles.actionStack : null]}>
            <Button
              disabled={busy}
              fullWidth
              onPress={() => closeDecline()}
              size="sm"
              variant="secondary">
              Cancel
            </Button>
          </View>
          <View style={[styles.action, stacked ? styles.actionStack : null]}>
            <Button
              disabled={busy}
              fullWidth
              loading={declineMutation.isPending}
              onPress={() => {
                void handleDecline();
              }}
              size="sm"
              variant="danger">
              Decline invite
            </Button>
          </View>
        </View>
        <View style={styles.declineHint}>
          <X color={theme.colors.textMuted} size={ms(12)} />
          <Pressable onPress={() => closeDecline()}>
            <AppText color="muted" variant="caption">
              Your personal profile stays if you decline.
            </AppText>
          </Pressable>
        </View>
      </KeyboardSheet>
    </>
  );
}

const styles = StyleSheet.create({
  lead: {
    marginBottom: vs(14),
  },
  inviteCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(18),
    padding: s(12),
    gap: vs(10),
    marginBottom: vs(16),
  },
  inviteHead: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: s(10),
  },
  inviteIcon: {
    width: ms(32),
    height: ms(32),
    borderRadius: ms(10),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  section: {
    marginBottom: vs(10),
  },
  profileCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    padding: s(12),
    gap: vs(10),
    marginBottom: vs(10),
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
  rolePill: {
    alignSelf: 'flex-start',
    borderRadius: ms(8),
    paddingHorizontal: s(8),
    paddingVertical: vs(3),
  },
  meta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: s(6),
  },
  actions: {
    flexDirection: 'row',
    gap: s(8),
  },
  actionsStack: {
    flexDirection: 'column',
  },
  action: {
    flex: 1,
    minWidth: 0,
  },
  actionStack: {
    flex: 0,
    width: '100%',
  },
  activeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
  },
  empty: {
    borderWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed',
    borderRadius: ms(16),
    padding: s(16),
    gap: vs(6),
  },
  declineLead: {
    marginTop: vs(6),
    marginBottom: vs(12),
  },
  reason: {
    minHeight: ms(88),
    borderWidth: 1,
    borderRadius: ms(12),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    marginTop: vs(6),
    marginBottom: vs(8),
    textAlignVertical: 'top',
  },
  declineHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    marginTop: vs(10),
    marginBottom: vs(4),
  },
});
