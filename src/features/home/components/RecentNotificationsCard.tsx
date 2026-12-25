/**
 * Latest live notifications on the My Space desk.
 */

import { Pressable, StyleSheet, View } from 'react-native';
import { Bell } from 'lucide-react-native';

import { compactTime } from '@/features/notifications/lib/group-notifications';
import type { AppNotification } from '@/features/notifications/types/notification.types';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type RecentNotificationsCardProps = {
  items: AppNotification[];
  loading?: boolean;
  onOpenInbox: () => void;
  onOpenItem: (item: AppNotification) => void;
};

export function RecentNotificationsCard({
  items,
  loading = false,
  onOpenInbox,
  onOpenItem,
}: RecentNotificationsCardProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
        },
      ]}>
      <View style={styles.head}>
        <View style={[styles.icon, { backgroundColor: theme.colors.primaryMuted }]}>
          <Bell color={theme.colors.primary} size={ms(16)} strokeWidth={2.1} />
        </View>
        <View style={styles.headCopy}>
          <AppText variant="label" weight="semibold">
            Recent notifications
          </AppText>
          <AppText color="muted" variant="caption">
            Follows, comments, and prep alerts
          </AppText>
        </View>
        <Pressable accessibilityRole="button" hitSlop={ms(8)} onPress={onOpenInbox}>
          <AppText color="brand" variant="caption" weight="semibold">
            Inbox
          </AppText>
        </Pressable>
      </View>

      {loading ? (
        <AppText color="muted" variant="caption">
          Loading alerts…
        </AppText>
      ) : items.length === 0 ? (
        <AppText color="secondary" variant="caption">
          No alerts yet. Follows, comments, and course reminders show here.
        </AppText>
      ) : (
        items.map((item) => {
          const actor = item.actors[0]?.name?.trim();
          const title = actor ? `${actor} ${item.headline}` : item.headline;
          return (
          <Pressable
            accessibilityRole="button"
            key={item.id}
            onPress={() => onOpenItem(item)}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: item.unread ? theme.colors.primaryMuted : 'transparent',
                opacity: pressed ? 0.88 : 1,
              },
            ]}>
            <View style={styles.rowCopy}>
              <AppText numberOfLines={2} variant="caption" weight="semibold">
                {title}
              </AppText>
              {item.detail ? (
                <AppText color="muted" numberOfLines={1} variant="caption">
                  {item.detail}
                </AppText>
              ) : null}
            </View>
            <AppText color="muted" variant="caption">
              {compactTime(item.createdAt)}
            </AppText>
          </Pressable>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(14),
    paddingVertical: vs(14),
    gap: vs(8),
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
  },
  icon: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(12),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headCopy: {
    flex: 1,
    minWidth: 0,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(8),
    borderRadius: ms(12),
    paddingHorizontal: s(8),
    paddingVertical: vs(8),
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
});
