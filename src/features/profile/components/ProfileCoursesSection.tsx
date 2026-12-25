/**
 * Published courses on an institute or educator public profile.
 */

import { StyleSheet, View } from 'react-native';

import { CourseExploreCard } from '@/features/learn/components/CourseExploreCard';
import { useProfileCoursesQuery } from '@/features/learn/hooks/useCourseQueries';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Spinner } from '@/shared/ui';

type Props = {
  kind: 'institute' | 'educator';
  profileId: string;
  isOwn?: boolean;
  onOpenCourse: (slug: string) => void;
};

export function ProfileCoursesSection({
  kind,
  profileId,
  isOwn,
  onOpenCourse,
}: Props) {
  const theme = useTheme();
  const query = useProfileCoursesQuery(kind, profileId, true);
  const items = query.data?.items ?? [];

  return (
    <View style={[styles.section, { borderColor: theme.colors.border }]}>
      <AppText variant="label" weight="bold">
        Courses
      </AppText>
      {query.isPending ? (
        <Spinner />
      ) : query.isError ? (
        <AppText color="muted" variant="caption">
          Could not load courses. Pull to refresh or open this profile again.
        </AppText>
      ) : items.length === 0 ? (
        <AppText color="muted" variant="caption">
          {isOwn
            ? 'Publish a course to list it here for visitors.'
            : 'No published courses yet.'}
        </AppText>
      ) : (
        <View style={styles.list}>
          {items.map((course) => (
            <CourseExploreCard
              key={course.id}
              course={course}
              onPress={() => onOpenCourse(course.slug)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(14),
    gap: vs(10),
  },
  list: {
    gap: vs(4),
  },
});
