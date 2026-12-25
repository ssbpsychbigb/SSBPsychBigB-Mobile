/**
 * Enrolled learners for one studio course. No CSV on the phone.
 */

import { StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';

import type { RootStackParamList } from '@/app/navigation/types';
import { useAuthStore } from '@/features/auth';
import { courseStudioApi } from '@/features/institute/api/course-studio.api';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import {
  AppText,
  SocialStackChrome,
  Spinner,
  usePullToRefresh,
} from '@/shared/ui';

type Props = NativeStackScreenProps<RootStackParamList, 'StudioCourseLearners'>;

/**
 * Counts come from the enrollments summary the API already returns.
 */
export function StudioCourseLearnersScreen({ route }: Props) {
  const theme = useTheme();
  const { courseId } = route.params;
  const token = useAuthStore((state) => state.accessToken);
  const learners = useQuery({
    queryKey: ['studio', 'learners', courseId, token],
    enabled: Boolean(token),
    queryFn: () => courseStudioApi.listLearners(courseId, token as string),
  });
  const summary = useQuery({
    queryKey: ['studio', 'enrollments', courseId, token],
    enabled: Boolean(token),
    queryFn: () => courseStudioApi.enrollments(token as string, courseId),
  });
  const refreshControl = usePullToRefresh(async () => {
    await Promise.all([learners.refetch(), summary.refetch()]);
  });
  const items = learners.data?.items || [];
  const counts = summary.data?.summary;

  return (
    <SocialStackChrome
      refreshControl={refreshControl}
      subtitle="Enrolled learners and progress"
      title="Students">
      {counts ? (
        <View style={styles.stats}>
          <Stat label="Enrolled" value={counts.enrollments} />
          <Stat label="Completed" value={counts.completed} />
          <Stat label="Paid" value={counts.paidEnrolled} />
          <Stat label="Free" value={counts.freeEnrolled} />
        </View>
      ) : null}
      {learners.isLoading ? <Spinner label="Loading students" /> : null}
      {learners.isError ? (
        <AppText color="danger" variant="caption">
          {(learners.error as Error)?.message || 'Could not load students.'}
        </AppText>
      ) : null}
      {!learners.isLoading && items.length === 0 ? (
        <AppText color="muted" variant="caption">
          No students enrolled yet.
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
            {row.name}
          </AppText>
          <AppText color="secondary" variant="caption">
            {row.progressPct}% · {row.source}
            {row.status ? ` · ${row.status}` : ''}
          </AppText>
        </View>
      ))}
    </SocialStackChrome>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.stat,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
        },
      ]}>
      <AppText color="muted" variant="caption" weight="semibold">
        {label}
      </AppText>
      <AppText variant="title" weight="bold">
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    marginBottom: vs(12),
  },
  stat: {
    width: '47%',
    flexGrow: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    padding: s(12),
    gap: vs(4),
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    padding: s(12),
    gap: vs(3),
    marginBottom: vs(8),
  },
});
