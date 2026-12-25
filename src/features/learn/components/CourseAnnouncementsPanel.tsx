/**
 * Course announcements for enrolled learners and course staff.
 */

import { Pressable, StyleSheet, View } from 'react-native';
import { Megaphone } from 'lucide-react-native';

import { useCourseAnnouncementsQuery } from '@/features/learn/hooks/useCourseEngagementQueries';
import { dueAnnouncements } from '@/features/learn/lib/announcement';
import { formatRelativeTime } from '@/features/learn/lib/format-course';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Spinner } from '@/shared/ui';

type Props = {
  slug: string;
  enabled: boolean;
};

/**
 * Card list under the syllabus. Future scheduled posts stay hidden.
 */
export function CourseAnnouncementsPanel({ slug, enabled }: Props) {
  const theme = useTheme();
  const query = useCourseAnnouncementsQuery(slug, enabled);
  const items = dueAnnouncements(query.data?.items);

  if (!enabled) {
    return null;
  }

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}>
      <View style={styles.head}>
        <View
          style={[
            styles.icon,
            { backgroundColor: theme.colors.primaryMuted },
          ]}>
          <Megaphone color={theme.colors.primary} size={ms(16)} strokeWidth={2} />
        </View>
        <View style={styles.headCopy}>
          <AppText variant="label" weight="bold">
            Announcements
          </AppText>
          <AppText color="muted" variant="caption">
            Notes from the educator for this course
          </AppText>
        </View>
      </View>

      {query.isLoading && !query.data ? (
        <View style={styles.loading}>
          <Spinner />
        </View>
      ) : query.isError ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => void query.refetch()}
          style={styles.retry}>
          <AppText color="secondary" variant="body">
            Could not load announcements.
          </AppText>
          <AppText color="brand" variant="caption" weight="semibold">
            Tap to try again
          </AppText>
        </Pressable>
      ) : items.length === 0 ? (
        <AppText color="muted" style={styles.empty} variant="body">
          No announcements yet from the educator.
        </AppText>
      ) : (
        <View style={styles.list}>
          {items.map((row, index) => (
            <View
              key={row.id}
              style={[
                styles.item,
                index > 0
                  ? {
                      borderTopColor: theme.colors.border,
                      borderTopWidth: StyleSheet.hairlineWidth,
                    }
                  : null,
              ]}>
              <AppText variant="label" weight="semibold">
                {row.title}
              </AppText>
              <AppText color="muted" variant="caption">
                {row.author?.name || 'Educator'}
                {row.createdAt || row.publishedAt
                  ? ` · ${formatRelativeTime(row.publishedAt || row.createdAt)}`
                  : ''}
              </AppText>
              <AppText color="secondary" style={styles.body} variant="body">
                {row.body}
              </AppText>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: vs(14),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(14),
    paddingVertical: vs(14),
    gap: vs(12),
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
  },
  icon: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  headCopy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
  loading: {
    paddingVertical: vs(8),
    alignItems: 'flex-start',
  },
  retry: {
    minHeight: ms(44),
    justifyContent: 'center',
    gap: vs(4),
  },
  empty: {
    paddingTop: vs(2),
  },
  list: {
    gap: vs(4),
  },
  item: {
    paddingTop: vs(12),
    paddingBottom: vs(4),
    gap: vs(4),
  },
  body: {
    marginTop: vs(2),
  },
});
