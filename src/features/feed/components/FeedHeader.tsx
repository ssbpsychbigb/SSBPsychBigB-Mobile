/**
 * Feed header — brand left; News + Search + Bell + Messages right.
 * AI stays on the center Mentor FAB so it never covers the logo.
 */

import { Pressable, StyleSheet, View } from 'react-native';
import { Bell, MessageCircle, Newspaper, Search } from 'lucide-react-native';

import { fontSize, ms, s } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, BrandLogo } from '@/shared/ui';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';

export type FeedHeaderProps = {
  unreadNotifications?: number;
  unreadMessages?: number;
  onOpenNews: () => void;
  onOpenNotifications: () => void;
  onOpenMessages: () => void;
  onOpenSearch: () => void;
};

/**
 * Sticky top chrome. News is a first-class header action; AI is not.
 */
export function FeedHeader({
  unreadNotifications = 0,
  unreadMessages = 0,
  onOpenNews,
  onOpenNotifications,
  onOpenMessages,
  onOpenSearch,
}: FeedHeaderProps) {
  const theme = useTheme();

  return (
    <ScreenHeader padded={false} style={styles.row}>
      <View style={styles.brand}>
        <BrandLogo size="header" />
      </View>

      <View style={styles.actions}>
        <HeaderIcon
          accessibilityLabel="News"
          onPress={onOpenNews}
          borderColor={theme.colors.border}
          backgroundColor={theme.colors.background}>
          <Newspaper color={theme.colors.text} size={ms(17)} strokeWidth={2} />
        </HeaderIcon>
        <HeaderIcon
          accessibilityLabel="Search"
          onPress={onOpenSearch}
          borderColor={theme.colors.border}
          backgroundColor={theme.colors.background}>
          <Search color={theme.colors.text} size={ms(17)} strokeWidth={2} />
        </HeaderIcon>
        <HeaderIcon
          accessibilityLabel={
            unreadNotifications > 0
              ? `Notifications, ${unreadNotifications} unread`
              : 'Notifications'
          }
          onPress={onOpenNotifications}
          borderColor={theme.colors.border}
          backgroundColor={theme.colors.background}>
          <Bell color={theme.colors.text} size={ms(17)} strokeWidth={2} />
          <CountBadge count={unreadNotifications} color={theme.colors.danger} />
        </HeaderIcon>
        <HeaderIcon
          accessibilityLabel={
            unreadMessages > 0 ? `Messages, ${unreadMessages} unread` : 'Messages'
          }
          onPress={onOpenMessages}
          borderColor={theme.colors.border}
          backgroundColor={theme.colors.background}>
          <MessageCircle color={theme.colors.text} size={ms(17)} strokeWidth={2} />
          <CountBadge count={unreadMessages} color={theme.colors.danger} />
        </HeaderIcon>
      </View>
    </ScreenHeader>
  );
}

function HeaderIcon({
  children,
  onPress,
  accessibilityLabel,
  borderColor,
  backgroundColor,
}: {
  children: React.ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  borderColor: string;
  backgroundColor: string;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      hitSlop={ms(4)}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconBtn,
        {
          backgroundColor,
          borderColor,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      {children}
    </Pressable>
  );
}

function CountBadge({ count, color }: { count: number; color: string }) {
  if (count <= 0) {
    return null;
  }
  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <AppText color="inverse" style={styles.badgeText} weight="bold">
        {count > 9 ? '9+' : String(count)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    justifyContent: 'space-between',
    gap: s(12),
  },
  brand: {
    flexShrink: 1,
    flexGrow: 0,
    justifyContent: 'center',
    maxWidth: s(132),
    minWidth: 0,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    flexShrink: 0,
    marginLeft: 'auto',
  },
  iconBtn: {
    width: ms(34),
    height: ms(34),
    borderRadius: ms(17),
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -ms(3),
    right: -ms(3),
    minWidth: ms(18),
    minHeight: ms(18),
    borderRadius: ms(9),
    paddingHorizontal: ms(4),
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: fontSize(10),
    lineHeight: fontSize(12),
    includeFontPadding: true,
  },
});
