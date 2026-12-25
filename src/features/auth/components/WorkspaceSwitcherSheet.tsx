/**
 * Bottom sheet for switching personal and institute workspaces from You.
 */

import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WorkspaceAvatar } from '@/features/auth/components/WorkspaceAvatar';
import { WorkspaceSwitcher } from '@/features/auth/components/WorkspaceSwitcher';
import { resolveWorkspaceIdentity } from '@/features/auth/lib/auth-routing';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type WorkspaceSwitcherSheetProps = {
  visible: boolean;
  onClose: () => void;
};

export function WorkspaceSwitcherSheet({
  visible,
  onClose,
}: WorkspaceSwitcherSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuthStore((state) => state.user);
  const identity = resolveWorkspaceIdentity(user);

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={visible}>
      <View style={styles.modal}>
        <Pressable
          accessibilityLabel="Close workspace switcher"
          accessibilityRole="button"
          onPress={onClose}
          style={styles.backdrop}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.background,
              paddingBottom: insets.bottom + vs(10),
            },
          ]}>
          <View style={[styles.grabber, { backgroundColor: theme.colors.border }]} />
          <View style={styles.hero}>
            <WorkspaceAvatar
              name={identity.name}
              photoPath={identity.photoPath}
              size={48}
            />
            <View style={styles.heroCopy}>
              <AppText numberOfLines={2} variant="subtitle" weight="bold">
                {identity.name}
              </AppText>
              <AppText color="muted" numberOfLines={1} variant="caption">
                {identity.subtitle || 'Active workspace'}
              </AppText>
            </View>
          </View>
          <ScrollView
            bounces={false}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={styles.list}>
            <WorkspaceSwitcher onPicked={onClose} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(13,30,52,0.45)',
  },
  sheet: {
    maxHeight: '82%',
    borderTopLeftRadius: ms(22),
    borderTopRightRadius: ms(22),
    paddingTop: vs(8),
  },
  grabber: {
    alignSelf: 'center',
    width: ms(36),
    height: vs(4),
    borderRadius: ms(2),
    marginBottom: vs(10),
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
    paddingHorizontal: s(20),
    paddingBottom: vs(12),
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
  list: {
    flexGrow: 0,
  },
});
