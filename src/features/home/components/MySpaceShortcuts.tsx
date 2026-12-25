/**
 * Jump-in grid on the student My Space desk.
 */

import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import {
  Bookmark,
  BookOpen,
  ClipboardList,
  FileEdit,
  Hash,
  MessageCircle,
  Sparkles,
  UserRound,
  type LucideIcon,
} from 'lucide-react-native';

import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type MySpaceShortcutKey =
  | 'learning'
  | 'practice'
  | 'mentor'
  | 'communities'
  | 'saved'
  | 'drafts'
  | 'messages'
  | 'profile';

type Shortcut = {
  key: MySpaceShortcutKey;
  label: string;
  hint: string;
  Icon: LucideIcon;
};

const SHORTCUTS: Shortcut[] = [
  { key: 'learning', label: 'My Learning', hint: 'Resume courses', Icon: BookOpen },
  { key: 'practice', label: 'Practice', hint: 'Tests & mocks', Icon: ClipboardList },
  { key: 'mentor', label: 'AI Mentor', hint: 'Ask anything', Icon: Sparkles },
  { key: 'communities', label: 'Communities', hint: 'Clubs', Icon: Hash },
  { key: 'saved', label: 'Saved', hint: 'Your library', Icon: Bookmark },
  { key: 'drafts', label: 'Drafts', hint: 'Unpublished', Icon: FileEdit },
  { key: 'messages', label: 'Messages', hint: 'Inbox', Icon: MessageCircle },
  { key: 'profile', label: 'Profile', hint: 'Public page', Icon: UserRound },
];

export type MySpaceShortcutsProps = {
  onOpen: (key: MySpaceShortcutKey) => void;
};

export function MySpaceShortcuts({ onOpen }: MySpaceShortcutsProps) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const columns = width >= 600 ? 4 : 2;
  const gap = s(8);
  const tileWidth = Math.max(0, (width - s(32) - gap * (columns - 1)) / columns);
  const showHint = width >= 390;

  return (
    <View style={styles.wrap}>
      <AppText style={styles.heading} variant="label" weight="semibold">
        Jump in
      </AppText>
      <View style={[styles.grid, { gap }]}>
        {SHORTCUTS.map((item) => {
          const Icon = item.Icon;
          return (
            <Pressable
              accessibilityLabel={`${item.label}. ${item.hint}`}
              accessibilityRole="button"
              key={item.key}
              onPress={() => onOpen(item.key)}
              style={({ pressed }) => [
                styles.tile,
                {
                  width: tileWidth,
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}>
              <View
                style={[
                  styles.icon,
                  { backgroundColor: theme.colors.primaryMuted },
                ]}>
                <Icon color={theme.colors.primary} size={ms(18)} strokeWidth={2.1} />
              </View>
              <AppText numberOfLines={2} style={styles.label} variant="label" weight="semibold">
                {item.label}
              </AppText>
              {showHint ? (
                <AppText color="muted" numberOfLines={1} variant="caption">
                  {item.hint}
                </AppText>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: vs(10),
  },
  heading: {
    marginTop: vs(2),
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tile: {
    minHeight: vs(96),
    alignItems: 'flex-start',
    gap: vs(6),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(12),
  },
  icon: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    width: '100%',
  },
});
