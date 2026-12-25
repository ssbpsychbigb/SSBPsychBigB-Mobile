/**
 * Course communication — announcements, schedule, unanswered questions.
 */

import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { RootStackParamList } from '@/app/navigation/types';
import { useAuthStore } from '@/features/auth';
import { courseStudioApi } from '@/features/institute/api/course-studio.api';
import { isStudioLive } from '@/features/studio/lib/studio-status';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import {
  AppDateField,
  AppText,
  Button,
  SocialStackChrome,
  Spinner,
  usePullToRefresh,
} from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

type Props = NativeStackScreenProps<RootStackParamList, 'StudioCourseComms'>;

function formatWhen(value?: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

/**
 * Learners only see messages after the course is live.
 */
export function StudioCourseCommsScreen({ route }: Props) {
  const theme = useTheme();
  const { courseId } = route.params;
  const token = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();
  const courseQuery = useQuery({
    queryKey: ['studio', 'course', courseId, token],
    enabled: Boolean(token),
    queryFn: () => courseStudioApi.get(courseId, token as string),
  });
  const course = courseQuery.data;
  const live = isStudioLive(course?.status || '');
  const announcements = useQuery({
    queryKey: ['studio', 'announcements', courseId, token],
    enabled: Boolean(token && live),
    queryFn: () => courseStudioApi.listAnnouncements(courseId, token as string),
  });
  const questions = useQuery({
    queryKey: ['studio', 'questions', token],
    enabled: Boolean(token && live),
    queryFn: () => courseStudioApi.unansweredQuestions(token as string),
  });
  const refreshControl = usePullToRefresh(async () => {
    await Promise.all([
      courseQuery.refetch(),
      announcements.refetch(),
      questions.refetch(),
    ]);
  });

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('18:00');

  const rows = announcements.data?.items || [];
  const unanswered = useMemo(
    () =>
      (questions.data?.items || []).filter(
        (row) => row.course?.id === courseId,
      ),
    [courseId, questions.data?.items],
  );

  const post = useMutation({
    mutationFn: async (schedule: boolean) => {
      if (!token) throw new Error('Sign in first.');
      if (title.trim().length < 3 || body.trim().length < 3) {
        throw new Error('Add a title and a message.');
      }
      let scheduledAt: string | undefined;
      if (schedule) {
        if (!date) throw new Error('Pick a date to schedule.');
        const stamp = new Date(`${date}T${time || '18:00'}:00`);
        if (Number.isNaN(stamp.getTime()) || stamp.getTime() <= Date.now()) {
          throw new Error('Pick a future date and time.');
        }
        scheduledAt = stamp.toISOString();
      }
      return courseStudioApi.createAnnouncement(
        courseId,
        { title: title.trim(), body: body.trim(), scheduledAt },
        token,
      );
    },
    onSuccess: async (_data, schedule) => {
      setTitle('');
      setBody('');
      await queryClient.invalidateQueries({
        queryKey: ['studio', 'announcements', courseId],
      });
      showToast.success(schedule ? 'Announcement scheduled' : 'Announcement sent');
    },
    onError: (error) =>
      showErrorToast(error, 'Could not post the announcement.', 'Studio'),
  });

  return (
    <SocialStackChrome
      refreshControl={refreshControl}
      subtitle="Announcements and unanswered questions"
      title={course?.title || 'Communication'}>
      {courseQuery.isLoading ? <Spinner label="Loading course" /> : null}
      {course && !live ? (
        <AppText color="secondary" variant="caption">
          Publish this course first. Learners only see messages after it is live.
        </AppText>
      ) : null}

      {live ? (
        <>
          <Field
            label="Title"
            onChangeText={setTitle}
            placeholder="Class note"
            value={title}
          />
          <Field
            label="Message"
            multiline
            onChangeText={setBody}
            placeholder="What enrolled students should know."
            value={body}
          />
          <AppDateField
            label="Schedule date"
            onChange={setDate}
            value={date}
          />
          <Field
            label="Time"
            onChangeText={setTime}
            placeholder="18:00"
            value={time}
          />
          <View style={styles.actions}>
            <Button
              loading={post.isPending}
              onPress={() => post.mutate(false)}>
              Post now
            </Button>
            <Button
              loading={post.isPending}
              onPress={() => post.mutate(true)}
              variant="secondary">
              Schedule
            </Button>
          </View>

          <AppText style={styles.heading} variant="label" weight="bold">
            Sent and scheduled
          </AppText>
          {rows.length === 0 ? (
            <AppText color="muted" variant="caption">
              No announcements yet.
            </AppText>
          ) : null}
          {rows.map((row) => (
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
                {row.title}
              </AppText>
              <AppText color="muted" variant="caption">
                {row.status === 'scheduled' ? 'Scheduled' : 'Sent'}
                {row.scheduledAt
                  ? ` · ${formatWhen(row.scheduledAt)}`
                  : row.publishedAt
                    ? ` · ${formatWhen(row.publishedAt)}`
                    : ''}
              </AppText>
              <AppText color="secondary" variant="caption">
                {row.body}
              </AppText>
            </View>
          ))}

          <AppText style={styles.heading} variant="label" weight="bold">
            Unanswered questions
          </AppText>
          {unanswered.length === 0 ? (
            <AppText color="muted" variant="caption">
              No unanswered questions.
            </AppText>
          ) : null}
          {unanswered.map((row) => (
            <View
              key={row.id}
              style={[
                styles.card,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}>
              <AppText variant="caption" weight="semibold">
                {row.author?.name || 'Learner'}
              </AppText>
              <AppText color="secondary" variant="caption">
                {row.body}
              </AppText>
            </View>
          ))}
        </>
      ) : null}
    </SocialStackChrome>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
}) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <AppText variant="caption" weight="semibold">
        {label}
      </AppText>
      <TextInput
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        style={[
          styles.input,
          multiline ? styles.area : null,
          {
            color: theme.colors.text,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surface,
            fontFamily: resolveFontFamily('regular'),
          },
        ]}
        value={value}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: vs(6),
    marginBottom: vs(12),
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    minHeight: ms(46),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    fontSize: ms(15),
  },
  area: {
    minHeight: ms(96),
    textAlignVertical: 'top',
  },
  actions: {
    gap: vs(8),
    marginBottom: vs(8),
  },
  heading: {
    marginTop: vs(10),
    marginBottom: vs(8),
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    padding: s(12),
    gap: vs(4),
    marginBottom: vs(8),
  },
});
