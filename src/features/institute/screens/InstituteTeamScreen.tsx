/**
 * Institute team roster with assigned courses.
 */

import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth';
import { instituteTeamApi } from '@/features/institute/api/institute-team.api';
import { examGoalLabel } from '@/features/auth/constants/exam-goals';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, SocialStackChrome, Spinner, usePullToRefresh } from '@/shared/ui';

/**
 * Shows faculty, role, subjects, and courses assigned to each member.
 */
export function InstituteTeamScreen() {
  const theme = useTheme();
  const token = useAuthStore((state) => state.accessToken);
  const teamQuery = useQuery({
    queryKey: ['institute', 'team', token],
    enabled: Boolean(token),
    queryFn: () => instituteTeamApi.list(token as string),
  });
  const members = (teamQuery.data || []).filter(
    (member) =>
      member.accountStatus !== 'invited' && member.accountStatus !== 'ended',
  );
  const refreshControl = usePullToRefresh(() => teamQuery.refetch());

  return (
    <SocialStackChrome
      refreshControl={refreshControl}
      subtitle="Courses under each name"
      title="Team">
      {teamQuery.isLoading ? <Spinner label="Loading team" /> : null}
      {teamQuery.isError ? (
        <AppText color="danger" variant="caption">
          {(teamQuery.error as Error)?.message || 'Could not load the team.'}
        </AppText>
      ) : null}
      {!teamQuery.isLoading && members.length === 0 ? (
        <AppText color="secondary" variant="caption">
          No active faculty yet.
        </AppText>
      ) : null}
      {members.map((member) => {
        const courses = member.assignedCourses || [];
        const subjects = (member.examGoals || [])
          .map((goal) => examGoalLabel(goal))
          .filter(Boolean)
          .join(', ');
        return (
          <View
            key={member.id}
            style={[
              styles.card,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}>
            <AppText variant="label" weight="semibold">
              {member.fullName || 'Educator'}
            </AppText>
            <AppText color="secondary" variant="caption">
              {member.customRoleName ||
                (member.role === 'institute_admin' ? 'Admin' : 'Educator')}
              {subjects ? ` · ${subjects}` : ''}
            </AppText>
            <AppText color="muted" style={styles.courses} variant="caption">
              {courses.length
                ? courses.map((course) => course.title).join(' · ')
                : 'No courses assigned yet'}
            </AppText>
          </View>
        );
      })}
    </SocialStackChrome>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(14),
    paddingVertical: vs(12),
    gap: vs(3),
    marginBottom: vs(8),
  },
  courses: {
    marginTop: vs(4),
  },
});
