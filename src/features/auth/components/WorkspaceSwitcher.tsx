/**
 * Personal vs institute workspace list. Hidden when the account has one space.
 */

import { Pressable, StyleSheet, View } from 'react-native';
import { Check } from 'lucide-react-native';

import { WorkspaceAvatar } from '@/features/auth/components/WorkspaceAvatar';
import { useSwitchEducatorProfile } from '@/features/auth/hooks/useSwitchEducatorProfile';
import { listWorkspaces } from '@/features/auth/lib/auth-routing';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type WorkspaceSwitcherProps = {
  onPicked?: () => void;
};

/**
 * Compact rows: avatar, name, role line, and a check on the active space.
 */
export function WorkspaceSwitcher({ onPicked }: WorkspaceSwitcherProps) {
  const theme = useTheme();
  const user = useAuthStore((state) => state.user);
  const { isSwitching, switchWorkspace } = useSwitchEducatorProfile();
  const workspaces = listWorkspaces(user);

  if (!user || workspaces.length < 2) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      <AppText color="muted" style={styles.kicker} variant="caption" weight="semibold">
        Workspaces
      </AppText>
      {workspaces.map((item) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: item.active, busy: isSwitching }}
          disabled={item.active || isSwitching}
          key={item.id}
          onPress={() => {
            onPicked?.();
            void switchWorkspace(
              item.id,
              {
                title: 'Workspace switched',
                description: item.label,
              },
              item.kind,
            );
          }}
          style={({ pressed }) => [
            styles.row,
            {
              backgroundColor: item.active
                ? theme.colors.primaryMuted
                : pressed
                  ? theme.colors.surface
                  : 'transparent',
              opacity: isSwitching && !item.active ? 0.7 : 1,
            },
          ]}>
          <WorkspaceAvatar name={item.label} photoPath={item.photoPath} size={40} />
          <View style={styles.copy}>
            <AppText numberOfLines={1} variant="label" weight="semibold">
              {item.label}
            </AppText>
            <AppText color="muted" numberOfLines={1} variant="caption">
              {item.detail}
            </AppText>
          </View>
          {item.active ? (
            <View
              style={[
                styles.check,
                { backgroundColor: theme.colors.primary },
              ]}>
              <Check color="#FFFFFF" size={ms(12)} strokeWidth={2.6} />
            </View>
          ) : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: s(12),
    paddingBottom: vs(8),
    gap: vs(4),
  },
  kicker: {
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    paddingHorizontal: s(8),
    paddingTop: vs(4),
    paddingBottom: vs(2),
  },
  row: {
    minHeight: ms(56),
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
    borderRadius: ms(14),
    paddingHorizontal: s(8),
    paddingVertical: vs(8),
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: vs(1),
  },
  check: {
    width: ms(22),
    height: ms(22),
    borderRadius: ms(11),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
