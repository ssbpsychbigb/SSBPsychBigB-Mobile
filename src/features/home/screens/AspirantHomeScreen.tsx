/**
 * Student My Space desk — shortcuts, countdown, mission, alerts, courses.
 */

import { useCallback } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react-native';

import { useAppTabsActions } from '@/app/navigation/AppTabsContext';
import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { isLearnerUser, useAuthStore } from '@/features/auth';
import { useOpenAuth } from '@/features/auth/hooks/useOpenAuth';
import { examGoalLabel } from '@/features/auth/constants/exam-goals';
import { MySpaceShortcuts, type MySpaceShortcutKey } from '@/features/home/components/MySpaceShortcuts';
import { OfficerReadinessCard } from '@/features/home/components/OfficerReadinessCard';
import { OnboardingNudgeCard } from '@/features/home/components/OnboardingNudgeCard';
import { PrepCountdownCard } from '@/features/home/components/PrepCountdownCard';
import { RecentNotificationsCard } from '@/features/home/components/RecentNotificationsCard';
import { RecommendedCoursesCard } from '@/features/home/components/RecommendedCoursesCard';
import { greetingForHour } from '@/features/home/lib/days-until';
import { courseApi } from '@/features/learn/api/course.api';
import { CourseLearningCard } from '@/features/learn/components/CourseLearningCard';
import {
  useClaimDailyMissionMutation,
  useDailyMissionQuery,
} from '@/features/learn/hooks/useCoursePathQueries';
import { useMyLearningQuery } from '@/features/learn/hooks/useCourseQueries';
import { useNotificationsQuery } from '@/features/notifications/hooks/useNotificationQueries';
import { notificationTarget } from '@/features/notifications/lib/notification-target';
import { profileApi } from '@/features/profile/api/profile.api';
import { hidesDefencePortfolio } from '@/features/profile/lib/profile-role';
import { APP_CONFIG } from '@/shared/constants/config';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Button, SocialStackChrome, usePullToRefresh } from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

export function AspirantHomeScreen() {
  const theme = useTheme();
  const goRoot = useRootNavigate();
  const { jumpTo } = useAppTabsActions();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  const openLogin = useOpenAuth('Login');
  const openRegister = useOpenAuth('Register');
  const mine = useMyLearningQuery(Boolean(user));
  const mission = useDailyMissionQuery(Boolean(user));
  const claimMission = useClaimDailyMissionMutation();
  const alerts = useNotificationsQuery(token);
  const resume = mine.data?.items?.[0];
  const today = mission.data;
  const examGoal = user?.examGoal || user?.examGoals?.[0] || '';
  const learner = isLearnerUser(user);
  const hideReadiness = hidesDefencePortfolio(user?.role);

  const profileQuery = useQuery({
    queryKey: ['member-profile', user?.username ?? ''],
    enabled: Boolean(token && user?.username),
    queryFn: () => profileApi.getByUsername(user!.username!, token),
  });

  const recommendedQuery = useQuery({
    queryKey: ['courses', 'recommended', examGoal || 'all', token || 'guest'],
    enabled: Boolean(user),
    queryFn: () =>
      courseApi.list({
        examGoal: examGoal || undefined,
        sort: 'popular',
        limit: 4,
        token,
      }),
    staleTime: 20_000,
  });

  const refreshAll = useCallback(
    () =>
      Promise.all([
        profileQuery.refetch(),
        mission.refetch(),
        mine.refetch(),
        alerts.refetch(),
        recommendedQuery.refetch(),
        queryClient.invalidateQueries({ queryKey: ['member-profile'] }),
      ]).then(() => undefined),
    [alerts, mine, mission, profileQuery, queryClient, recommendedQuery],
  );

  const refreshControl = usePullToRefresh(refreshAll);

  useFocusEffect(
    useCallback(() => {
      if (!token) {
        return;
      }
      void profileQuery.refetch();
      void mission.refetch();
      void mine.refetch();
      void alerts.refetch();
      void recommendedQuery.refetch();
    }, [alerts, mine, mission, profileQuery, recommendedQuery, token]),
  );

  if (!token || !user) {
    return (
      <SocialStackChrome subtitle="Sign in to open your prep desk" title="My Space">
        <View style={styles.guest}>
          <AppText variant="subtitle" weight="bold">
            Your prep desk lives here
          </AppText>
          <AppText color="secondary" variant="caption">
            Exam countdown, today’s mission, drafts, and shortcuts sit on My Space after you join.
          </AppText>
          <Button fullWidth onPress={openRegister}>
            Join BIGB
          </Button>
          <Button fullWidth onPress={openLogin} variant="secondary">
            Log in
          </Button>
        </View>
      </SocialStackChrome>
    );
  }

  const displayName = user.fullName?.trim() || APP_CONFIG.appName;
  const firstName = displayName.split(/\s+/)[0] || displayName;
  const requiredTasks = (today?.tasks || []).filter((task) => !task.optional);
  const missionDone = requiredTasks.filter((task) => task.done).length;
  const missionTotal = requiredTasks.length;
  const recentAlerts = alerts.data?.pages[0]?.items.slice(0, 4) ?? [];
  const courses = (recommendedQuery.data?.items || []).slice(0, 4);
  const attemptDate = profileQuery.data?.attemptDate || user.attemptDate || null;
  const dateLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const openShortcut = (key: MySpaceShortcutKey) => {
    if (key === 'learning') {
      goRoot('Learn', { hub: 'mine' });
      return;
    }
    if (key === 'practice') {
      goRoot('Learn', { hub: 'tests' });
      return;
    }
    if (key === 'mentor') {
      jumpTo('mentor');
      return;
    }
    if (key === 'communities') {
      jumpTo('communities');
      return;
    }
    if (key === 'saved') {
      goRoot('Bookmarks');
      return;
    }
    if (key === 'drafts') {
      goRoot('Drafts');
      return;
    }
    if (key === 'messages') {
      goRoot('Messages');
      return;
    }
    if (user.username) {
      goRoot('MemberProfile', { username: user.username, name: displayName });
      return;
    }
    jumpTo('profile');
  };

  const openMission = () => {
    if (today?.complete && !today.claimed) {
      claimMission.mutate(undefined, {
        onSuccess: () => showToast.success('Mission claimed'),
        onError: (error) => showErrorToast(error, 'Could not claim'),
      });
      return;
    }
    const next = today?.continueCourse;
    if (next?.lastLessonId) {
      goRoot('LessonPlayer', {
        slug: next.slug,
        lessonId: next.lastLessonId,
      });
      return;
    }
    if (resume?.continueLesson) {
      goRoot('LessonPlayer', {
        slug: resume.course.slug,
        lessonId: resume.continueLesson.id,
      });
      return;
    }
    goRoot('Learn');
  };

  return (
    <SocialStackChrome
      refreshControl={refreshControl}
      subtitle={`${greetingForHour(new Date().getHours())}, ${firstName}`}
      title="My Space">
      <View style={styles.body}>
        <AppText color="brand" style={styles.kicker} variant="caption" weight="semibold">
          {dateLabel}
        </AppText>
        <AppText color="secondary" variant="caption">
          Learning, clubs, saved work, and today’s mission — all in one place.
        </AppText>
        {examGoal ? (
          <View
            style={[
              styles.goalChip,
              { backgroundColor: theme.colors.primaryMuted },
            ]}>
            <AppText color="brand" variant="caption" weight="semibold">
              {examGoalLabel(examGoal)}
            </AppText>
          </View>
        ) : null}

        <MySpaceShortcuts onOpen={openShortcut} />

        {learner ? (
          <OnboardingNudgeCard
            onContinue={() => goRoot('Onboarding')}
            user={user}
          />
        ) : null}

        <PrepCountdownCard
          attemptDate={attemptDate}
          missionDone={missionDone}
          missionTotal={missionTotal}
          hideReadiness={hideReadiness}
          onSetDate={() => goRoot('EditProfile')}
          readinessBand={profileQuery.data?.officerReadiness?.bandLabel}
          readinessScore={profileQuery.data?.officerReadiness?.score}
        />

        <View
          style={[styles.mission, { backgroundColor: theme.colors.primary }]}>
          <AppText color="inverse" variant="caption">
            {"Today's mission"}
          </AppText>
          <AppText color="inverse" variant="subtitle" weight="bold">
            {today?.streakHint || 'Warm up with focused practice'}
          </AppText>
          {today?.tasks?.length ? (
            today.tasks.slice(0, 3).map((task) => (
              <AppText key={task.id} color="inverse" variant="caption">
                {task.done ? '✓' : '○'} {task.label}
                {task.target > 1 ? `  ${task.current}/${task.target}` : ''}
              </AppText>
            ))
          ) : (
            <AppText color="inverse" variant="caption">
              Consistency beats intensity. Open Learn to continue your prep.
            </AppText>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={openMission}
            style={({ pressed }) => [
              styles.missionCta,
              { opacity: pressed ? 0.88 : 1 },
            ]}>
            <AppText color="brand" variant="label">
              {today?.complete && !today.claimed
                ? 'Claim today'
                : resume
                  ? 'Continue'
                  : 'Start learning'}
            </AppText>
            <ChevronRight color={theme.colors.primary} size={ms(18)} />
          </Pressable>
        </View>

        <AppText variant="subtitle" weight="bold">
          Continue learning
        </AppText>
        {resume ? (
          <CourseLearningCard
            item={resume}
            onContinue={() => {
              if (resume.continueLesson) {
                goRoot('LessonPlayer', {
                  slug: resume.course.slug,
                  lessonId: resume.continueLesson.id,
                });
                return;
              }
              goRoot('CourseDetail', { slug: resume.course.slug });
            }}
            onPress={() => goRoot('CourseDetail', { slug: resume.course.slug })}
          />
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => goRoot('Learn')}
            style={[
              styles.empty,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}>
            <AppText variant="label">No course in progress yet</AppText>
            <AppText color="secondary" variant="caption">
              Start a course and it will show up here for one-tap resume.
            </AppText>
          </Pressable>
        )}

        <RecentNotificationsCard
          items={recentAlerts}
          loading={alerts.isPending}
          onOpenInbox={() => goRoot('Notifications')}
          onOpenItem={(item) => {
            const target = notificationTarget(item);
            if (!target) {
              goRoot('Notifications');
              return;
            }
            if (target.type === 'tab') {
              jumpTo(target.key);
              return;
            }
            goRoot(target.name, target.params as never);
          }}
        />

        {hideReadiness ? null : (
          <OfficerReadinessCard
            onEditProfile={() => goRoot('EditProfile')}
            onOpenProfile={
              user.username
                ? () =>
                    goRoot('MemberProfile', {
                      username: user.username!,
                      name: displayName,
                    })
                : undefined
            }
            readiness={profileQuery.data?.officerReadiness}
          />
        )}

        <RecommendedCoursesCard
          courses={courses}
          examGoal={examGoal}
          loading={recommendedQuery.isPending}
          onOpenCatalogue={() => goRoot('Learn')}
          onOpenCourse={(slug) => goRoot('CourseDetail', { slug })}
        />
      </View>
    </SocialStackChrome>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingBottom: vs(12),
    gap: vs(14),
  },
  guest: {
    gap: vs(12),
    paddingBottom: vs(12),
  },
  kicker: {
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  goalChip: {
    alignSelf: 'flex-start',
    borderRadius: ms(999),
    paddingHorizontal: s(10),
    paddingVertical: vs(5),
  },
  mission: {
    borderRadius: ms(16),
    paddingHorizontal: s(16),
    paddingVertical: vs(16),
    gap: ms(6),
  },
  missionCta: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
    backgroundColor: '#FFFFFF',
    paddingHorizontal: s(14),
    paddingVertical: vs(10),
    borderRadius: ms(12),
    marginTop: vs(4),
  },
  empty: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    paddingHorizontal: s(14),
    paddingVertical: vs(14),
    gap: vs(4),
  },
});
