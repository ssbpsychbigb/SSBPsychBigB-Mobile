/**
 * Compact Saved row for mixed All results and news.
 */

import { Image, Pressable, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { BookOpen, FileText, Newspaper, Play } from 'lucide-react-native';

import type { SavedLibraryItem } from '@/features/bookmark/lib/saved-library';
import { courseCoverSource } from '@/features/learn/lib/course-cover';
import { ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

const KIND_LABEL: Record<SavedLibraryItem['kind'], string> = {
  post: 'Post',
  clip: 'Clip',
  news: 'News',
  course: 'Course',
};

function coverSource(item: SavedLibraryItem): ImageSourcePropType | null {
  if (item.kind === 'news') {
    const uri = resolveUploadUrl(item.article?.coverPhotoPath);
    return uri ? { uri } : null;
  }
  if (item.kind === 'course' && item.course) {
    return courseCoverSource(item.course);
  }
  const media = item.post?.media?.[0];
  if (!media) {
    return null;
  }
  const uri = resolveUploadUrl(media.thumbnail || media.url) || media.url;
  return uri ? { uri } : null;
}

export type SavedLibraryRowProps = {
  item: SavedLibraryItem;
  onPress: () => void;
};

export function SavedLibraryRow({ item, onPress }: SavedLibraryRowProps) {
  const theme = useTheme();
  const cover = coverSource(item);
  const Icon =
    item.kind === 'news'
      ? Newspaper
      : item.kind === 'course'
        ? BookOpen
        : item.kind === 'clip'
          ? Play
          : FileText;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
          opacity: pressed ? 0.92 : 1,
        },
      ]}>
      <View style={[styles.thumb, { backgroundColor: theme.colors.surface }]}>
        {cover ? (
          <Image resizeMode="cover" source={cover} style={styles.thumbImage} />
        ) : (
          <Icon color={theme.colors.primary} size={ms(20)} strokeWidth={2} />
        )}
      </View>
      <View style={styles.copy}>
        <AppText color="brand" variant="caption" weight="semibold">
          {KIND_LABEL[item.kind]}
        </AppText>
        <AppText numberOfLines={2} variant="label" weight="semibold">
          {item.title}
        </AppText>
        {item.excerpt && item.excerpt !== item.title ? (
          <AppText color="muted" numberOfLines={1} variant="caption">
            {item.excerpt}
          </AppText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(12),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(10),
    paddingVertical: vs(10),
  },
  thumb: {
    width: ms(64),
    height: ms(64),
    borderRadius: ms(12),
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
});
