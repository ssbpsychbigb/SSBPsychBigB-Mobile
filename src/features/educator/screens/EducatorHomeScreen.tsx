/**
 * Freelancer educator home — collabs, questions, quiet learners, shortcuts.
 */

import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  BadgeCheck,
  BookOpen,
  Handshake,
  MessageCircle,
  Users,
} from 'lucide-react-native';

import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { useAuthStore } from '@/features/auth';
import { courseStudioApi } from '@/features/institute/api/course-studio.api';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Screen, Spinner, usePullToRefresh } from '@/shared/ui';

/**
 * Personal brand desk. Collaborations stay one tap away.
 */
export function EducatorHomeScreen() {
  const theme = useTheme();
  const goRoot = useRootNavigate();
  const token = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const profiles = user?.profiles || [];
  const pending = profiles.filter(
    (row) => row.type === 'institute' && row.status === 'invited',
  ).length;
  const active = profiles.filter(
    (row) => row.type === 'institute' && row.status === 'active',
  ).length;

  const questions = useQuery({
    queryKey: ['studio', 'questions', token],
    enabled: Boolean(token),
    queryFn: () => courseStudioApi.unansweredQuestions(token as string),
  });
  const inactive = useQuery({
    queryKey: ['studio', 'inactive', token],
    enabled: Boolean(token),
    queryFn: () => courseStudioApi.inactiveLearners(token as string, 7),
  });
  const refreshControl = usePullToRefresh(async () => {
    await Promise.all([questions.refetch(), inactive.refetch()]);
  });

  const firstName = user?.fullName?.split(' ')[0] || 'there';
  const unanswered = questions.data?.items || [];
  const quiet = inactive.data?.items || [];

  return (
    <Screen safeTop={false}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={refreshControl}
        showsVerticalScrollIndicator={false}>
        <AppText variant="title" weight="bold">
          Welcome, {firstName}
        </AppText>
        <AppText color="secondary" variant="caption">
          Your personal educator brand. Courses, collaborations, and clubs stay
          on this account.
        </AppText>

        <View style={styles.stats}>
          <Stat
            hint="Verified"
            icon={<BadgeCheck color={theme.colors.primary} size={ms(16)} />}
            label="Status"
            value="Educator"
          />
          <Stat
            hint="Institutes"
            icon={<Handshake color={theme.colors.primary} size={ms(16)} />}
            label="Active"
            value={String(active)}
          />
          <Stat
            hint="Invites"
            icon={<Users color={theme.colors.primary} size={ms(16)} />}
            label="Pending"
            value={String(pending)}
          />
        </View>

        <View style={styles.shortcuts}>
          <Shortcut
            label="My courses"
            onPress={() => goRoot('StudioCourses')}
          />
          <Shortcut
            label="Collaborations"
            onPress={() => goRoot('EducatorCollaborations')}
          />
          <Shortcut
            label="Communities"
            onPress={() => goRoot('App', { screen: 'communities' })}
          />
        </View>

        <Pressable
          onPress={() => goRoot('EducatorCollaborations')}
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <AppText variant="label" weight="semibold">
            {pending
              ? `${pending} pending invite${pending === 1 ? '' : 's'}`
              : 'No pending invites'}
          </AppText>
          <AppText color="secondary" variant="caption">
            {active} active collaboration{active === 1 ? '' : 's'}. Open the
            inbox to accept or join with a code.
          </AppText>
        </Pressable>

        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <View style={styles.head}>
            <MessageCircle color={theme.colors.primary} size={ms(16)} />
            <AppText variant="label" weight="semibold">
              Unanswered questions
            </AppText>
          </View>
          {questions.isLoading ? <Spinner size="small" /> : null}
          {!questions.isLoading && unanswered.length === 0 ? (
            <AppText color="muted" variant="caption">
              Inbox is clear.
            </AppText>
          ) : null}
          {unanswered.slice(0, 6).map((row) => (
            <Pressable
              key={row.id}
              onPress={() => {
                if (row.course?.id) {
                  goRoot('StudioCourseComms', { courseId: row.course.id });
                  return;
                }
                goRoot('StudioCourses');
              }}
              style={styles.row}>
              <View style={styles.flex}>
                <AppText numberOfLines={1} variant="caption" weight="semibold">
                  {row.author?.name || 'Learner'}
                </AppText>
                <AppText color="muted" numberOfLines={2} variant="caption">
                  {row.course?.title || 'Course'} · {row.body}
                </AppText>
              </View>
              <AppText color="brand" variant="caption" weight="semibold">
                Reply
              </AppText>
            </Pressable>
          ))}
        </View>

        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <View style={styles.head}>
            <BookOpen color={theme.colors.primary} size={ms(16)} />
            <AppText variant="label" weight="semibold">
              Quiet learners
            </AppText>
          </View>
          <AppText color="muted" variant="caption">
            Under 80% with no activity for 7 days.
          </AppText>
          {inactive.isLoading ? <Spinner size="small" /> : null}
          {!inactive.isLoading && quiet.length === 0 ? (
            <AppText color="muted" variant="caption">
              No inactive learners right now.
            </AppText>
          ) : null}
          {quiet.slice(0, 6).map((row) => (
            <View key={row.enrollmentId} style={styles.row}>
              <View style={styles.flex}>
                <AppText numberOfLines={1} variant="caption" weight="semibold">
                  {row.learner?.name || 'Learner'}
                </AppText>
                <AppText color="muted" numberOfLines={1} variant="caption">
                  {row.course?.title || 'Course'} · {row.progressPct}%
                </AppText>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}

function Stat({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
}) {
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
      {icon}
      <AppText color="muted" variant="caption" weight="semibold">
        {label}
      </AppText>
      <AppText numberOfLines={1} variant="label" weight="bold">
        {value}
      </AppText>
      <AppText color="muted" variant="caption">
        {hint}
      </AppText>
    </View>
  );
}

function Shortcut({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.shortcut,
        {
          backgroundColor: theme.colors.primaryMuted,
          borderColor: theme.colors.border,
        },
      ]}>
      <AppText color="brand" numberOfLines={1} variant="caption" weight="semibold">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: s(16),
    paddingTop: vs(12),
    paddingBottom: vs(32),
    gap: vs(12),
  },
  stats: {
    flexDirection: 'row',
    gap: s(8),
  },
  stat: {
    flex: 1,
    minWidth: 0,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    padding: s(10),
    gap: vs(2),
  },
  shortcuts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
  },
  shortcut: {
    minHeight: ms(40),
    paddingHorizontal: s(12),
    borderRadius: ms(999),
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(18),
    padding: s(14),
    gap: vs(8),
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
    minHeight: ms(44),
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
});
