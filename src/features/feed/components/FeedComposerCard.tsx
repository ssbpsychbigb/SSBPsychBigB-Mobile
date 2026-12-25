/**
 * LinkedIn-style composer teaser card.
 */

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  Award,
  BarChart3,
  HelpCircle,
  Image as ImageIcon,
  Smile,
  Video,
  type LucideIcon,
} from 'lucide-react-native';

import { resolveWorkspaceIdentity } from '@/features/auth/lib/auth-routing';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { getUserInitials } from '@/features/home/lib/user-initials';
import { ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AppText, AvatarFace } from '@/shared/ui';

export type FeedComposerCardProps = {
  isAuthed: boolean;
  displayName?: string | null;
  onAction: (kind: 'compose' | 'photo' | 'video' | 'poll' | 'question' | 'achievement') => void;
  footer?: ReactNode;
};

const ACTIONS: Array<{
  kind: 'photo' | 'video' | 'poll' | 'question' | 'achievement';
  label: string;
  Icon: LucideIcon;
}> = [
  { kind: 'photo', label: 'Photo', Icon: ImageIcon },
  { kind: 'video', label: 'Video', Icon: Video },
  { kind: 'poll', label: 'Poll', Icon: BarChart3 },
  { kind: 'question', label: 'Ask', Icon: HelpCircle },
  { kind: 'achievement', label: 'Win', Icon: Award },
];

/**
 * Share box — guests tap through to join; signed-in users open compose.
 */
export function FeedComposerCard({
  isAuthed,
  displayName,
  onAction,
  footer,
}: FeedComposerCardProps) {
  const theme = useTheme();
  const user = useAuthStore((state) => state.user);
  const identity = isAuthed ? resolveWorkspaceIdentity(user) : null;
  const postingAsInstitute = identity?.kind === 'institute';
  const photo = isAuthed ? resolveUploadUrl(identity?.photoPath) : null;
  const initials = isAuthed
    ? getUserInitials(identity?.name || displayName || user?.fullName)
    : 'B';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
        },
      ]}>
      <View style={styles.top}>
        <View
          style={[
            styles.avatar,
            {
              backgroundColor: theme.colors.primaryMuted,
              borderColor: theme.colors.primary,
              overflow: 'hidden',
            },
          ]}>
          <AvatarFace label={initials} size={ms(40)} tone="brand" uri={photo} />
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => onAction('compose')}
          style={({ pressed }) => [
            styles.field,
            {
              backgroundColor:
                theme.mode === 'dark'
                  ? theme.colors.primaryMuted
                  : theme.palette.primary[50],
              borderColor: theme.colors.border,
              opacity: pressed ? 0.92 : 1,
            },
          ]}>
          <AppText color="muted" numberOfLines={2} style={styles.placeholder} variant="body">
            {isAuthed
              ? postingAsInstitute
                ? `Share as ${identity?.name || 'your institute'}…`
                : 'Share with the community…'
              : 'Join to share a photo or thought…'}
          </AppText>
          <Smile color={theme.colors.textMuted} size={ms(18)} strokeWidth={1.8} />
        </Pressable>
      </View>

      <View style={[styles.actions, { borderTopColor: theme.colors.border }]}>
        {ACTIONS.map(({ kind, label, Icon }) => (
          <Pressable
            accessibilityLabel={label}
            accessibilityRole="button"
            key={kind}
            onPress={() => onAction(kind)}
            style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}>
            <Icon color={theme.colors.primary} size={ms(18)} strokeWidth={2} />
            <AppText numberOfLines={1} variant="caption" weight="semibold">
              {label}
            </AppText>
          </Pressable>
        ))}
      </View>
      {footer}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(10),
    paddingTop: vs(12),
    paddingBottom: vs(4),
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
    paddingHorizontal: s(2),
    paddingBottom: vs(10),
  },
  avatar: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  field: {
    flex: 1,
    minHeight: ms(40),
    borderRadius: ms(20),
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: s(14),
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
  },
  placeholder: {
    flex: 1,
    minWidth: 0,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  action: {
    flex: 1,
    minWidth: 0,
    minHeight: ms(52),
    alignItems: 'center',
    justifyContent: 'center',
    gap: vs(3),
    paddingHorizontal: s(2),
    paddingVertical: vs(8),
  },
});
