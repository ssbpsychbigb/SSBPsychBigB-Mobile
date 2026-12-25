/**
 * One universal search hit — photo, title, kind.
 */

import { Image, Pressable, StyleSheet, View } from 'react-native';
import { BookOpen, Building2, FileText, Users } from 'lucide-react-native';

import { courseCoverSource } from '@/features/learn/lib/course-cover';
import { SEARCH_KIND_LABEL, type SearchHit, type SearchKind } from '@/features/search/types';
import { getRoleLabel } from '@/features/home/lib/role-label';
import type { AuthRole } from '@/features/auth/types/auth.types';
import { getUserInitials } from '@/features/home/lib/user-initials';
import { ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AppText, AvatarFace } from '@/shared/ui';

export type SearchHitRowProps = {
  hit: SearchHit;
  onPress: () => void;
};

export function SearchHitRow({ hit, onPress }: SearchHitRowProps) {
  const theme = useTheme();
  const photo = resolveUploadUrl(hit.photoPath);
  const courseCover =
    hit.kind === 'course'
      ? courseCoverSource({ coverPath: hit.photoPath, slug: hit.slug })
      : null;
  const detail =
    hit.subtitle ||
    (hit.kind === 'person' || hit.kind === 'institute'
      ? getRoleLabel(hit.role as AuthRole)
      : SEARCH_KIND_LABEL[hit.kind]);
  const round = hit.kind === 'person' || hit.kind === 'institute';

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.88 : 1 }]}>
      <View
        style={[
          styles.thumb,
          {
            backgroundColor: round ? theme.colors.primary : theme.colors.primaryMuted,
            borderRadius: round ? ms(22) : ms(12),
          },
        ]}>
        {hit.kind === 'person' || hit.kind === 'institute' ? (
          photo ? (
            <AvatarFace label={getUserInitials(hit.title)} size={ms(44)} uri={photo} />
          ) : hit.kind === 'institute' ? (
            <Building2 color="#FFFFFF" size={ms(16)} />
          ) : (
            <AvatarFace label={getUserInitials(hit.title)} size={ms(44)} />
          )
        ) : courseCover ? (
          <Image resizeMode="cover" source={courseCover} style={styles.thumbImage} />
        ) : photo ? (
          <Image resizeMode="cover" source={{ uri: photo }} style={styles.thumbImage} />
        ) : (
          <KindIcon color={theme.colors.primary} kind={hit.kind} />
        )}
      </View>
      <View style={styles.copy}>
        <AppText numberOfLines={2} variant="body" weight="semibold">
          {hit.title}
        </AppText>
        <AppText color="muted" numberOfLines={1} variant="caption">
          {detail}
        </AppText>
      </View>
      <AppText color="muted" style={styles.kind} variant="caption" weight="semibold">
        {SEARCH_KIND_LABEL[hit.kind]}
      </AppText>
    </Pressable>
  );
}

function KindIcon({ kind, color }: { kind: SearchKind; color: string }) {
  if (kind === 'course') {
    return <BookOpen color={color} size={ms(16)} />;
  }
  if (kind === 'community') {
    return <Users color={color} size={ms(16)} />;
  }
  if (kind === 'institute') {
    return <Building2 color={color} size={ms(16)} />;
  }
  return <FileText color={color} size={ms(16)} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
    minHeight: ms(56),
    paddingVertical: vs(8),
  },
  thumb: {
    width: ms(44),
    height: ms(44),
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
  kind: {
    flexShrink: 0,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
});
