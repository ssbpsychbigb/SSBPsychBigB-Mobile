/**
 * Institute settings: publish approval, action log, custom roles.
 */

import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth';
import { courseStudioApi } from '@/features/institute/api/course-studio.api';
import {
  instituteTeamApi,
  type InstituteCustomRole,
} from '@/features/institute/api/institute-team.api';
import { ApiError } from '@/shared/api/types';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import {
  AppText,
  Button,
  SocialStackChrome,
  Spinner,
  usePullToRefresh,
} from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

function formatWhen(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Owner can change approval. Staff see the log and roles their permission allows.
 */
export function InstituteSettingsScreen() {
  const theme = useTheme();
  const token = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();
  const [roleName, setRoleName] = useState('');
  const [presetId, setPresetId] = useState('');
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);
  const [editing, setEditing] = useState<InstituteCustomRole | null>(null);

  const policyQuery = useQuery({
    queryKey: ['institute', 'publish-policy', token],
    enabled: Boolean(token),
    queryFn: () => courseStudioApi.getPublishPolicy(token as string),
  });
  const auditQuery = useQuery({
    queryKey: ['institute', 'audit', token],
    enabled: Boolean(token),
    queryFn: () => instituteTeamApi.audit(token as string),
  });
  const catalogQuery = useQuery({
    queryKey: ['institute', 'catalog', token],
    enabled: Boolean(token),
    queryFn: () => instituteTeamApi.catalog(token as string),
  });
  const rolesQuery = useQuery({
    queryKey: ['institute', 'roles', token],
    enabled: Boolean(token),
    queryFn: () => instituteTeamApi.listCustomRoles(token as string),
  });

  const policy = policyQuery.data;
  const approvalOn = policy?.requireCoursePublishApproval !== false;
  const presets = catalogQuery.data?.rolePresets || [];
  const permissions = catalogQuery.data?.permissions || [];
  const refreshControl = usePullToRefresh(() =>
    Promise.all([
      policyQuery.refetch(),
      auditQuery.refetch(),
      catalogQuery.refetch(),
      rolesQuery.refetch(),
    ]),
  );

  const savePolicy = useMutation({
    mutationFn: (next: boolean) =>
      courseStudioApi.setPublishPolicy(next, token as string),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['institute'] });
      showToast.success('Approval setting saved');
    },
    onError: (error) => {
      const message =
        error instanceof ApiError ? error.message : 'Could not save approval.';
      showErrorToast(error, message, 'Settings');
    },
  });

  const saveRole = useMutation({
    mutationFn: () => {
      const name = roleName.trim();
      if (editing) {
        return instituteTeamApi.updateCustomRole(token as string, editing.id, {
          name,
          permissions: selectedPerms,
        });
      }
      return instituteTeamApi.createCustomRole(token as string, {
        name,
        permissions: selectedPerms,
      });
    },
    onSuccess: async () => {
      setRoleName('');
      setSelectedPerms([]);
      setPresetId('');
      setEditing(null);
      await queryClient.invalidateQueries({ queryKey: ['institute', 'roles'] });
      showToast.success(editing ? 'Role updated' : 'Role created');
    },
    onError: (error) => {
      const message =
        error instanceof ApiError ? error.message : 'Could not save this role.';
      showErrorToast(error, message, 'Roles');
    },
  });

  const removeRole = useMutation({
    mutationFn: (roleId: string) =>
      instituteTeamApi.deleteCustomRole(token as string, roleId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['institute', 'roles'] });
      showToast.info('Role removed');
    },
    onError: (error) => {
      const message =
        error instanceof ApiError ? error.message : 'Could not remove this role.';
      showErrorToast(error, message, 'Roles');
    },
  });

  const grouped = useMemo(() => {
    const map = new Map<string, typeof permissions>();
    for (const row of permissions) {
      const list = map.get(row.group) || [];
      list.push(row);
      map.set(row.group, list);
    }
    return [...map.entries()];
  }, [permissions]);

  const applyPreset = (id: string) => {
    const preset = presets.find((row) => row.id === id);
    setPresetId(id);
    if (preset) {
      setRoleName((current) => current || preset.name);
      setSelectedPerms([...preset.permissions]);
    }
  };

  return (
    <SocialStackChrome
      refreshControl={refreshControl}
      subtitle="Approval, action log, and roles"
      title="Settings">
      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}>
        <AppText variant="label" weight="bold">
          Course approval
        </AppText>
        <AppText color="secondary" variant="caption">
          When this is on, an educator course stays in review until the institute
          accepts it.
        </AppText>
        {policyQuery.isLoading ? <Spinner size="small" /> : null}
        {policyQuery.isError ? (
          <AppText color="danger" variant="caption">
            {(policyQuery.error as Error)?.message ||
              'Could not load the approval setting.'}
          </AppText>
        ) : (
          <>
            <View style={styles.switchRow}>
              <AppText
                style={styles.switchCopy}
                variant="caption"
                weight="semibold">
                Require approval before educator courses go live
              </AppText>
              <Switch
                disabled={!policy?.canEditPolicy || savePolicy.isPending}
                onValueChange={(next) => savePolicy.mutate(next)}
                value={approvalOn}
              />
            </View>
            {!policy?.canEditPolicy ? (
              <AppText color="muted" variant="caption">
                Only the institute owner can change this.
              </AppText>
            ) : null}
          </>
        )}
        {savePolicy.isError ? (
          <AppText color="danger" variant="caption">
            {(savePolicy.error as Error)?.message || 'Could not save'}
          </AppText>
        ) : null}
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}>
        <AppText variant="label" weight="bold">
          Action log
        </AppText>
        <AppText color="secondary" variant="caption">
          Approvals, faculty revoke, instructor assignment, and publish policy.
        </AppText>
        {auditQuery.isLoading ? <Spinner size="small" /> : null}
        {auditQuery.isError ? (
          <AppText color="danger" variant="caption">
            {(auditQuery.error as Error)?.message || 'Could not load the log.'}
          </AppText>
        ) : null}
        {!auditQuery.isLoading && (auditQuery.data?.items || []).length === 0 ? (
          <AppText color="muted" variant="caption">
            No sensitive actions yet.
          </AppText>
        ) : null}
        {(auditQuery.data?.items || []).map((row) => (
          <View key={row.id} style={styles.logRow}>
            <AppText variant="caption" weight="semibold">
              {row.action.replace(/[._]/g, ' ')}
            </AppText>
            <AppText color="muted" variant="caption">
              {row.actor?.name || 'Staff'} · {formatWhen(row.createdAt)}
            </AppText>
          </View>
        ))}
      </View>

      <View
        style={[
          styles.card,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}>
        <AppText variant="label" weight="bold">
          Custom roles
        </AppText>
        <AppText color="secondary" variant="caption">
          Start from Admin, Course manager, Instructor, or Support, or edit the
          permissions.
        </AppText>
        {rolesQuery.isError ? (
          <AppText color="danger" variant="caption">
            {(rolesQuery.error as Error)?.message || 'Could not load roles.'}
          </AppText>
        ) : null}
        {(rolesQuery.data || []).map((role) => (
          <View key={role.id} style={styles.roleRow}>
            <View style={styles.roleCopy}>
              <AppText variant="caption" weight="semibold">
                {role.name}
              </AppText>
              <AppText color="muted" variant="caption">
                {role.permissions.length} permissions
              </AppText>
            </View>
            <Pressable
              onPress={() => {
                setEditing(role);
                setRoleName(role.name);
                setSelectedPerms([...role.permissions]);
              }}>
              <AppText color="brand" variant="caption" weight="semibold">
                Edit
              </AppText>
            </Pressable>
            <Pressable onPress={() => removeRole.mutate(role.id)}>
              <AppText color="danger" variant="caption" weight="semibold">
                Delete
              </AppText>
            </Pressable>
          </View>
        ))}

        <View style={styles.presets}>
          {presets.map((preset) => {
            const active = presetId === preset.id;
            return (
              <Pressable
                key={preset.id}
                onPress={() => applyPreset(preset.id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? theme.colors.primary
                      : theme.colors.background,
                    borderColor: active
                      ? theme.colors.primary
                      : theme.colors.border,
                  },
                ]}>
                <AppText
                  color={active ? 'inverse' : 'secondary'}
                  variant="caption"
                  weight="semibold">
                  {preset.name}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <TextInput
          onChangeText={setRoleName}
          placeholder="Role name"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              fontFamily: resolveFontFamily('regular'),
            },
          ]}
          value={roleName}
        />

        {grouped.map(([group, rows]) => (
          <View key={group} style={styles.permGroup}>
            <AppText color="muted" variant="caption" weight="semibold">
              {group}
            </AppText>
            {rows.map((row) => {
              const on = selectedPerms.includes(row.code);
              return (
                <Pressable
                  key={row.code}
                  onPress={() =>
                    setSelectedPerms((current) =>
                      on
                        ? current.filter((code) => code !== row.code)
                        : [...current, row.code],
                    )
                  }
                  style={styles.permRow}>
                  <View
                    style={[
                      styles.check,
                      {
                        borderColor: on
                          ? theme.colors.primary
                          : theme.colors.border,
                        backgroundColor: on
                          ? theme.colors.primary
                          : 'transparent',
                      },
                    ]}
                  />
                  <AppText style={styles.permCopy} variant="caption">
                    {row.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        ))}

        <Button
          disabled={!roleName.trim() || selectedPerms.length === 0}
          loading={saveRole.isPending}
          onPress={() => saveRole.mutate()}
          size="sm">
          {editing ? 'Save role' : 'Create role'}
        </Button>
      </View>
    </SocialStackChrome>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(14),
    paddingVertical: vs(14),
    gap: vs(8),
    marginBottom: vs(12),
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
  },
  switchCopy: {
    flex: 1,
  },
  logRow: {
    gap: vs(2),
    paddingVertical: vs(6),
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
    paddingVertical: vs(6),
  },
  roleCopy: {
    flex: 1,
    minWidth: 0,
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
  },
  chip: {
    minHeight: ms(34),
    paddingHorizontal: s(12),
    borderRadius: ms(999),
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  input: {
    minHeight: ms(44),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(12),
    paddingHorizontal: s(12),
  },
  permGroup: {
    gap: vs(6),
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
    minHeight: ms(36),
  },
  check: {
    width: ms(16),
    height: ms(16),
    borderRadius: ms(4),
    borderWidth: 1.5,
  },
  permCopy: {
    flex: 1,
  },
});
