/**
 * Thin My Space row for the feed composer. Opens the student desk.
 */

import { Pressable, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { showsStudentMySpace } from '@/features/home/screens/HomeScreen';
import { daysUntil } from '@/features/home/lib/days-until';
import { useDailyMissionQuery } from '@/features/learn/hooks/useCoursePathQueries';
import { useMyLearningQuery } from '@/features/learn/hooks/useCourseQueries';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type FeedMySpaceStripProps = {
  onOpen: () => void;
};

export function FeedMySpaceStrip({ onOpen }: FeedMySpaceStripProps) {
  const theme = useTheme();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  const show = Boolean(token && user && showsStudentMySpace(user));
  const missionQuery = useDailyMissionQuery(show);
  const learningQuery = useMyLearningQuery(show);

  if (!show || !user) {
    return null;
  }

  const days = daysUntil(user.attemptDate ? String(user.attemptDate).slice(0, 10) : '');
  const hasCountdown = days !== null && days >= 0;
  const tasks = (missionQuery.data?.tasks ?? []).filter((task) => !task.optional);
  const missionDone = tasks.filter((task) => task.done).length;
  const missionTotal = tasks.length;
  const courseTitle = learningQuery.data?.items?.[0]?.course.title;
  const examLabel = hasCountdown ? `${days}d` : 'Set date';
  const missionLabel = missionTotal ? `${missionDone}/${missionTotal}` : 'Mission';
  const summary = [examLabel, missionLabel, courseTitle].filter(Boolean).join(' · ');

  return (
    <Pressable
      accessibilityLabel={`Open My Space. ${summary}`}
      accessibilityRole="button"
      onPress={onOpen}
      style={({ pressed }) => [
        styles.row,
        {
          borderTopColor: theme.colors.border,
          opacity: pressed ? 0.86 : 1,
        },
      ]}>
      <AppText color="brand" variant="caption" weight="bold">
        My Space
      </AppText>
      <AppText
        color="secondary"
        numberOfLines={1}
        style={styles.summary}
        variant="caption"
        weight="semibold">
        {summary}
      </AppText>
      <ChevronRight color={theme.colors.primary} size={ms(16)} strokeWidth={2.3} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    minHeight: vs(36),
    marginTop: vs(2),
    paddingTop: vs(8),
    paddingBottom: vs(8),
    paddingHorizontal: s(4),
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  summary: {
    flex: 1,
    minWidth: 0,
  },
});
