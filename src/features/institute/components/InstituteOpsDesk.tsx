/**
 * Institute ops metrics and desk links.
 */

import { Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  GraduationCap,
  IndianRupee,
  Settings2,
  UsersRound,
} from 'lucide-react-native';

import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { useAuthStore } from '@/features/auth';
import { courseStudioApi } from '@/features/institute/api/course-studio.api';
import {
  instituteTeamApi,
  isPendingEducatorJoin,
} from '@/features/institute/api/institute-team.api';
import {
  canManageInstituteSettings,
  canViewInstituteCourses,
  canViewInstituteRevenue,
} from '@/features/institute/lib/institute-rbac';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

type Props = {
  instituteName: string;
};

/**
 * Course, student, and team counts for the institute workspace.
 */
export function InstituteOpsDesk({ instituteName }: Props) {
  const theme = useTheme();
  const goRoot = useRootNavigate();
  const token = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const showCourses = canViewInstituteCourses(user);
  const showRevenue = canViewInstituteRevenue(user);
  const showSettings = canManageInstituteSettings(user);

  const coursesQuery = useQuery({
    queryKey: ['institute', 'studio-courses', token],
    enabled: Boolean(token) && showCourses,
    queryFn: () => courseStudioApi.listMine(token as string),
  });
  const teamQuery = useQuery({
    queryKey: ['institute', 'team', token],
    enabled: Boolean(token),
    queryFn: () => instituteTeamApi.list(token as string),
  });

  const courses = coursesQuery.data?.items || [];
  const enrolled = courses.reduce(
    (sum, course) => sum + (course.stats?.enrolled || 0),
    0,
  );
  const live = courses.filter((course) => course.status === 'published').length;
  const drafts = courses.filter(
    (course) =>
      course.status === 'draft' || course.status === 'pending_review',
  ).length;
  const joinPending = (teamQuery.data ?? []).filter(isPendingEducatorJoin)
    .length;
  const coursePending = courses.filter(
    (course) => course.status === 'pending_review',
  ).length;
  const pendingActions = joinPending + coursePending;
  const loading = coursesQuery.isLoading || teamQuery.isLoading;

  const links = [
    {
      key: 'team',
      label: 'Team',
      hint: 'Faculty and assigned courses',
      Icon: UsersRound,
      show: true,
      onPress: () => goRoot('InstituteTeam'),
    },
    {
      key: 'courses',
      label: 'Courses',
      hint: coursesQuery.isError ? 'Unavailable' : `${live} published`,
      Icon: BookOpen,
      show: showCourses,
      onPress: () => goRoot('InstituteCourses'),
    },
    {
      key: 'students',
      label: 'Students',
      hint: 'Enrolled learners',
      Icon: GraduationCap,
      show: showCourses,
      onPress: () => goRoot('InstituteStudents'),
    },
    {
      key: 'revenue',
      label: 'Revenue',
      hint: 'Paid orders',
      Icon: IndianRupee,
      show: showRevenue,
      onPress: () => goRoot('InstituteRevenue'),
    },
    {
      key: 'settings',
      label: 'Settings',
      hint: 'Approval, log, roles',
      Icon: Settings2,
      show: showSettings,
      onPress: () => goRoot('InstituteSettings'),
    },
  ].filter((item) => item.show);

  return (
    <View style={styles.root}>
      <AppText color="brand" style={styles.kicker} weight="bold">
        INSTITUTE WORKSPACE
      </AppText>
      <AppText style={styles.title} weight="bold">
        {instituteName}
      </AppText>
      <AppText color="secondary" variant="caption">
        Course, student, and team operations.
      </AppText>
      {coursesQuery.isError ? (
        <AppText color="danger" variant="caption">
          {(coursesQuery.error as Error)?.message ||
            'Could not load course counts.'}
        </AppText>
      ) : null}

      <View style={styles.metrics}>
        <Metric
          hint={coursesQuery.isError ? 'Unavailable' : `${live} published`}
          label="Courses"
          value={
            loading || !showCourses || coursesQuery.isError
              ? '—'
              : String(courses.length)
          }
        />
        <Metric
          hint="Across courses"
          label="Students"
          value={
            loading || !showCourses || coursesQuery.isError
              ? '—'
              : String(enrolled)
          }
        />
        <Metric
          hint={coursesQuery.isError ? 'Unavailable' : 'Not on catalogue'}
          label="Drafts"
          value={
            loading || !showCourses || coursesQuery.isError
              ? '—'
              : String(drafts)
          }
        />
        <Metric
          hint="Joins and reviews"
          label="Pending"
          value={
            loading || coursesQuery.isError
              ? String(joinPending)
              : String(pendingActions)
          }
        />
      </View>

      <View style={styles.links}>
        {links.map((item) => (
          <Pressable
            key={item.key}
            onPress={item.onPress}
            style={[
              styles.link,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}>
            <View
              style={[
                styles.linkIcon,
                { backgroundColor: theme.colors.primaryMuted },
              ]}>
              <item.Icon color={theme.colors.primary} size={ms(16)} />
            </View>
            <View style={styles.linkCopy}>
              <AppText variant="label" weight="semibold">
                {item.label}
              </AppText>
              <AppText color="muted" numberOfLines={1} variant="caption">
                {item.hint}
              </AppText>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function Metric({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.metric,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
        },
      ]}>
      <AppText color="muted" variant="caption">
        {label}
      </AppText>
      <AppText style={styles.metricValue} weight="bold">
        {value}
      </AppText>
      <AppText color="secondary" numberOfLines={1} variant="caption">
        {hint}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: vs(6),
    marginBottom: vs(12),
  },
  kicker: {
    letterSpacing: 1.1,
    fontSize: ms(11),
  },
  title: {
    fontSize: ms(24),
    letterSpacing: -0.4,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    marginTop: vs(8),
  },
  metric: {
    width: '48%',
    flexGrow: 1,
    minWidth: s(140),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(12),
    gap: vs(2),
  },
  metricValue: {
    fontSize: ms(22),
    letterSpacing: -0.3,
  },
  links: {
    gap: vs(8),
    marginTop: vs(6),
  },
  link: {
    minHeight: ms(56),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
  },
  linkIcon: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkCopy: {
    flex: 1,
    minWidth: 0,
    gap: vs(1),
  },
});
