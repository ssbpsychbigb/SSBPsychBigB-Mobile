/**
 * Institute course list. Tapping a course opens the phone studio.
 */

import { Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react-native';

import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { useAuthStore } from '@/features/auth';
import { courseStudioApi } from '@/features/institute/api/course-studio.api';
import {
  canCreateStudioCourse,
  canReviewStudioCourse,
} from '@/features/studio/lib/studio-access';
import { studioStatusLabel } from '@/features/studio/lib/studio-status';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, SocialStackChrome, Spinner, usePullToRefresh } from '@/shared/ui';

/**
 * Studio course counts and status for the institute.
 */
export function InstituteCoursesScreen() {
  const theme = useTheme();
  const goRoot = useRootNavigate();
  const token = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const canCreate = canCreateStudioCourse(user);
  const canReview = canReviewStudioCourse(user);
  const query = useQuery({
    queryKey: ['institute', 'studio-courses', token],
    enabled: Boolean(token),
    queryFn: () => courseStudioApi.listMine(token as string),
  });
  const items = query.data?.items || [];
  const refreshControl = usePullToRefresh(() => query.refetch());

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
      subtitle="Published, draft, and review"
      title="Courses">
      {query.isLoading ? <Spinner label="Loading courses" /> : null}
      {query.isError ? (
        <AppText color="danger" variant="caption">
          {(query.error as Error)?.message || 'Could not load courses.'}
        </AppText>
      ) : null}
      {!query.isLoading && !query.isError && items.length === 0 ? (
        <AppText color="secondary" variant="caption">
          No studio courses yet.
        </AppText>
      ) : null}
      {items.map((course) => (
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
          <AppText variant="label" weight="semibold">
            {course.title}
          </AppText>
          <AppText color="secondary" variant="caption">
            {studioStatusLabel(course.status)}
            {course.stats?.enrolled != null
              ? ` · ${course.stats.enrolled} enrolled`
              : ''}
          </AppText>
          {course.status === 'pending_review' ? (
            <AppText color="brand" variant="caption" weight="semibold">
              {canReview ? 'Open to accept or reject' : 'Waiting for institute review'}
            </AppText>
          ) : null}
        </Pressable>
      ))}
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
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(14),
    paddingVertical: vs(12),
    gap: vs(3),
    marginBottom: vs(8),
  },
});
