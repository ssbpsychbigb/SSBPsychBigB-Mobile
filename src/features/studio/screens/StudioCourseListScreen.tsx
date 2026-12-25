/**
 * My courses — draft, review, published, unpublished.
 */

import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { BookOpen, Plus } from 'lucide-react-native';

import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { useAuthStore } from '@/features/auth';
import { courseStudioApi } from '@/features/institute/api/course-studio.api';
import { canCreateStudioCourse } from '@/features/studio/lib/studio-access';
import {
  studioStatusLabel,
  studioStatusTone,
} from '@/features/studio/lib/studio-status';
import { useQuery } from '@tanstack/react-query';
import { ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import {
  AppText,
  SocialStackChrome,
  Spinner,
  usePullToRefresh,
} from '@/shared/ui';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Draft' },
  { id: 'pending_review', label: 'Review' },
  { id: 'published', label: 'Live' },
  { id: 'unpublished', label: 'Hidden' },
] as const;

/**
 * Creator list. Students never open this screen.
 */
export function StudioCourseListScreen() {
  const theme = useTheme();
  const goRoot = useRootNavigate();
  const token = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const canCreate = canCreateStudioCourse(user);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['id']>('all');
  const query = useQuery({
    queryKey: ['studio', 'mine', token],
    enabled: Boolean(token),
    queryFn: () => courseStudioApi.listMine(token as string),
  });
  const refreshControl = usePullToRefresh(() => query.refetch());
  const items = useMemo(() => {
    const rows = query.data?.items || [];
    if (filter === 'all') {
      return rows;
    }
    return rows.filter((row) => row.status === filter);
  }, [filter, query.data?.items]);

  return (
    <SocialStackChrome
      refreshControl={refreshControl}
      rightSlot={
        canCreate ? (
          <Pressable
            accessibilityLabel="Create course"
            onPress={() => goRoot('StudioCourseCreate')}
            style={[styles.create, { backgroundColor: theme.colors.primary }]}>
            <Plus color="#FFFFFF" size={ms(16)} strokeWidth={2.4} />
            <AppText color="inverse" variant="caption" weight="semibold">
              New
            </AppText>
          </Pressable>
        ) : null
      }
      subtitle="Draft, review, live, and hidden"
      title="My courses">
      <View style={styles.filters}>
        {FILTERS.map((item) => {
          const on = filter === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => setFilter(item.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: on
                    ? theme.colors.primary
                    : theme.colors.surface,
                  borderColor: on ? theme.colors.primary : theme.colors.border,
                },
              ]}>
              <AppText
                color={on ? 'inverse' : 'secondary'}
                variant="caption"
                weight="semibold">
                {item.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {query.isLoading ? <Spinner label="Loading courses" /> : null}
      {query.isError ? (
        <AppText color="danger" variant="caption">
          {(query.error as Error)?.message || 'Could not load your courses.'}
        </AppText>
      ) : null}
      {!query.isLoading && !query.isError && items.length === 0 ? (
        <View
          style={[
            styles.empty,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <BookOpen color={theme.colors.textMuted} size={ms(28)} />
          <AppText variant="label" weight="semibold">
            No courses in this list
          </AppText>
          <AppText color="muted" variant="caption">
            {canCreate
              ? 'Create a draft, add a cover and a lesson, then publish.'
              : 'Assigned courses will show here.'}
          </AppText>
        </View>
      ) : null}

      {items.map((course) => {
        const cover = resolveUploadUrl(course.coverPath);
        return (
          <Pressable
            key={course.id}
            onPress={() => goRoot('StudioCourseEdit', { courseId: course.id })}
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}>
            <View
              style={[
                styles.cover,
                { backgroundColor: theme.colors.primaryMuted },
              ]}>
              {cover ? (
                <Image source={{ uri: cover }} style={styles.coverImage} />
              ) : (
                <BookOpen color={theme.colors.primary} size={ms(20)} />
              )}
            </View>
            <View style={styles.copy}>
              <AppText numberOfLines={2} variant="label" weight="semibold">
                {course.title}
              </AppText>
              <AppText
                color={studioStatusTone(course.status)}
                variant="caption"
                weight="semibold">
                {studioStatusLabel(course.status)}
                {course.stats?.enrolled != null
                  ? ` · ${course.stats.enrolled} enrolled`
                  : ''}
              </AppText>
            </View>
          </Pressable>
        );
      })}
    </SocialStackChrome>
  );
}

const styles = StyleSheet.create({
  create: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(4),
    minHeight: ms(36),
    paddingHorizontal: s(12),
    borderRadius: ms(999),
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    marginBottom: vs(12),
  },
  chip: {
    minHeight: ms(34),
    paddingHorizontal: s(12),
    borderRadius: ms(999),
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(18),
    padding: s(18),
    gap: vs(6),
    alignItems: 'flex-start',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(18),
    padding: s(12),
    marginBottom: vs(10),
  },
  cover: {
    width: ms(64),
    height: ms(64),
    borderRadius: ms(14),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: vs(4),
  },
});
