/**
 * Institute faculty storefront — name, photo, role, published courses.
 * The API does not return emails or permissions.
 */

import { Pressable, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';

import { getUserInitials } from '@/features/home/lib/user-initials';
import { profileApi } from '@/features/profile/api/profile.api';
import { ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AppText, AvatarFace, Spinner } from '@/shared/ui';

type Props = {
  username: string;
  token: string | null;
  isOwn?: boolean;
  onOpenProfile: (username: string, name: string) => void;
  onOpenCourse: (slug: string) => void;
};

export function ProfileFacultySection({
  username,
  token,
  isOwn,
  onOpenProfile,
  onOpenCourse,
}: Props) {
  const theme = useTheme();
  const query = useQuery({
    queryKey: ['member-profile-faculty', username],
    queryFn: () => profileApi.getFaculty(username, token),
  });
  const items = query.data?.items ?? [];

  return (
    <View style={[styles.section, { borderColor: theme.colors.border }]}>
      <AppText variant="label" weight="bold">
        Faculty
      </AppText>
      {query.isPending ? (
        <Spinner />
      ) : query.isError ? (
        <AppText color="muted" variant="caption">
          Could not load faculty.
        </AppText>
      ) : items.length === 0 ? (
        <AppText color="muted" variant="caption">
          {isOwn
            ? 'Invite instructors from Team to list them here.'
            : 'No faculty listed yet.'}
        </AppText>
      ) : (
        items.map((member) => {
          const photo = resolveUploadUrl(member.profilePhotoPath);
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
              <Pressable
                accessibilityRole="button"
                onPress={() => onOpenProfile(member.username, member.fullName)}
                style={styles.person}>
                <View
                  style={[
                    styles.avatar,
                    { backgroundColor: theme.colors.primaryMuted },
                  ]}>
                  <AvatarFace
                    label={getUserInitials(member.fullName)}
                    size={ms(48)}
                    tone="brand"
                    uri={photo}
                  />
                </View>
                <View style={styles.copy}>
                  <AppText variant="label" weight="semibold">
                    {member.fullName}
                  </AppText>
                  <AppText color="muted" variant="caption">
                    {member.roleTitle}
                  </AppText>
                </View>
              </Pressable>
              {member.courses.length > 0 ? (
                <View style={styles.courses}>
                  {member.courses.map((course) => (
                    <Pressable
                      key={course.id}
                      accessibilityRole="button"
                      onPress={() => onOpenCourse(course.slug)}
                      style={styles.courseHit}>
                      <AppText color="brand" variant="caption" weight="semibold">
                        {course.title}
                      </AppText>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(16),
    paddingVertical: vs(14),
    gap: vs(10),
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    paddingHorizontal: s(12),
    paddingVertical: vs(12),
    gap: vs(8),
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
    minHeight: ms(44),
  },
  avatar: {
    width: ms(48),
    height: ms(48),
    borderRadius: ms(24),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
  courses: {
    gap: vs(4),
    paddingLeft: s(60),
  },
  courseHit: {
    minHeight: ms(44),
    justifyContent: 'center',
  },
});
