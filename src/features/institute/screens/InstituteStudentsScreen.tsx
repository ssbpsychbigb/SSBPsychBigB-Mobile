/**
 * Institute student list. Spreadsheet export stays on web.
 */

import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth';
import { courseStudioApi } from '@/features/institute/api/course-studio.api';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, SocialStackChrome, Spinner, usePullToRefresh } from '@/shared/ui';

/**
 * Enrolled learners across institute courses.
 */
export function InstituteStudentsScreen() {
  const theme = useTheme();
  const token = useAuthStore((state) => state.accessToken);
  const query = useQuery({
    queryKey: ['institute', 'studio-enrollments', token],
    enabled: Boolean(token),
    queryFn: () => courseStudioApi.enrollments(token as string),
  });
  const summary = query.data?.summary;
  const items = query.data?.items || [];
  const refreshControl = usePullToRefresh(() => query.refetch());

  return (
    <SocialStackChrome
      refreshControl={refreshControl}
      subtitle="On-screen list only"
      title="Students">
      {summary ? (
        <View
          style={[
            styles.summary,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <AppText variant="label" weight="semibold">
            {summary.uniqueStudents} students · {summary.enrollments} enrollments
          </AppText>
          <AppText color="secondary" variant="caption">
            {summary.paidEnrolled} paid · {summary.freeEnrolled} free ·{' '}
            {summary.completed} completed
          </AppText>
        </View>
      ) : null}
      {query.isLoading ? <Spinner label="Loading students" /> : null}
      {query.isError ? (
        <AppText color="danger" variant="caption">
          {(query.error as Error)?.message || 'Could not load students.'}
        </AppText>
      ) : null}
      {!query.isLoading && !query.isError && items.length === 0 ? (
        <AppText color="secondary" variant="caption">
          No enrolled students yet.
        </AppText>
      ) : null}
      {items.map((row) => (
        <View
          key={row.id}
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <AppText variant="label" weight="semibold">
            {row.name || 'Student'}
          </AppText>
          <AppText color="secondary" variant="caption">
            {row.courseTitle || 'Course'} · {Math.round(row.progressPct || 0)}% ·{' '}
            {row.source}
          </AppText>
        </View>
      ))}
    </SocialStackChrome>
  );
}

const styles = StyleSheet.create({
  summary: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(14),
    paddingVertical: vs(12),
    gap: vs(3),
    marginBottom: vs(10),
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
