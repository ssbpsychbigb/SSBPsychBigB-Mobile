/**
 * Popular catalogue picks for the student's exam goal.
 */

import { Pressable, StyleSheet, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';

import { examGoalLabel } from '@/features/auth/constants/exam-goals';
import { CourseExploreCard } from '@/features/learn/components/CourseExploreCard';
import type { CourseCard } from '@/features/learn/types/course.types';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type RecommendedCoursesCardProps = {
  examGoal?: string | null;
  courses: CourseCard[];
  loading?: boolean;
  onOpenCatalogue: () => void;
  onOpenCourse: (slug: string) => void;
};

export function RecommendedCoursesCard({
  examGoal,
  courses,
  loading = false,
  onOpenCatalogue,
  onOpenCourse,
}: RecommendedCoursesCardProps) {
  const theme = useTheme();
  const label = examGoal ? examGoalLabel(examGoal) : 'Popular';

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
        },
      ]}>
      <View style={styles.head}>
        <View style={[styles.icon, { backgroundColor: theme.colors.primaryMuted }]}>
          <Sparkles color={theme.colors.primary} size={ms(16)} strokeWidth={2.1} />
        </View>
        <View style={styles.headCopy}>
          <AppText numberOfLines={2} variant="label" weight="semibold">
            Recommended for you
          </AppText>
          <AppText color="muted" numberOfLines={2} variant="caption">
            {label} courses from the catalogue
          </AppText>
        </View>
        <Pressable accessibilityRole="button" hitSlop={ms(8)} onPress={onOpenCatalogue}>
          <AppText color="brand" variant="caption" weight="semibold">
            Catalogue
          </AppText>
        </Pressable>
      </View>

      {loading ? (
        <AppText color="muted" variant="caption">
          Loading courses…
        </AppText>
      ) : courses.length === 0 ? (
        <AppText color="secondary" variant="caption">
          No matching courses yet. Open the catalogue to browse everything.
        </AppText>
      ) : (
        courses.map((course) => (
          <CourseExploreCard
            course={course}
            key={course.id}
            onPress={() => onOpenCourse(course.slug)}
          />
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(14),
    gap: vs(10),
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(10),
    paddingHorizontal: s(2),
  },
  icon: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(12),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headCopy: {
    flex: 1,
    minWidth: 0,
  },
});
