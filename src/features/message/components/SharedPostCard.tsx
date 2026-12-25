/**
 * Instagram-style shared post card inside a chat bubble.
 */

import { Image, StyleSheet, View } from 'react-native';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { usePostQuery } from '@/features/feed/hooks/usePostQueries';
import { sharedPostCaption } from '@/features/message/lib/shared-post-message';
import { getUserInitials } from '@/features/home/lib/user-initials';
import { ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AppText, AvatarFace } from '@/shared/ui';

export type SharedPostCardProps = {
  postId: string;
  mine?: boolean;
  fallbackCaption?: string;
};

export function SharedPostCard({
  postId,
  mine,
  fallbackCaption,
}: SharedPostCardProps) {
  const theme = useTheme();
  const token = useAuthStore((state) => state.accessToken);
  const postQuery = usePostQuery(postId, token);
  const post = postQuery.data;
  const photo =
    resolveUploadUrl(post?.media?.[0]?.thumbnail) ||
    resolveUploadUrl(post?.media?.[0]?.url);
  const author = post?.author?.fullName || 'BIGB member';
  const caption = post
    ? sharedPostCaption(post)
    : String(fallbackCaption || '').trim();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: mine ? 'rgba(255,255,255,0.14)' : theme.colors.surface,
          borderColor: mine ? 'rgba(255,255,255,0.22)' : theme.colors.border,
        },
      ]}>
      {photo ? (
        <Image
          accessibilityLabel="Shared post photo"
          source={{ uri: photo }}
          style={styles.photo}
        />
      ) : null}
      <View style={styles.copy}>
        <View style={styles.authorRow}>
          <View style={[styles.avatar, { backgroundColor: theme.colors.primary }]}>
            <AvatarFace
              label={getUserInitials(author)}
              size={ms(22)}
              uri={resolveUploadUrl(post?.author?.profilePhotoPath)}
            />
          </View>
          <AppText
            color={mine ? 'inverse' : 'primary'}
            numberOfLines={1}
            style={styles.author}
            variant="caption"
            weight="semibold">
            {postQuery.isPending
              ? 'Loading post…'
              : post
                ? author
                : 'Shared post'}
          </AppText>
        </View>
        {caption ? (
          <AppText
            color={mine ? 'inverse' : 'secondary'}
            numberOfLines={3}
            variant="caption">
            {caption}
          </AppText>
        ) : postQuery.isError ? (
          <AppText color={mine ? 'inverse' : 'muted'} variant="caption">
            Open the post to see the full content.
          </AppText>
        ) : null}
        <AppText
          color={mine ? 'inverse' : 'brand'}
          variant="caption"
          weight="semibold">
          View post
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: s(230),
    maxWidth: '100%',
    borderRadius: ms(14),
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: vs(128),
    backgroundColor: '#0D1E34',
  },
  copy: {
    paddingHorizontal: s(10),
    paddingVertical: vs(8),
    gap: vs(4),
  },
  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
  },
  avatar: {
    width: ms(22),
    height: ms(22),
    borderRadius: ms(11),
    overflow: 'hidden',
    flexShrink: 0,
  },
  author: {
    flex: 1,
    minWidth: 0,
  },
});
