/**
 * Recent posts from clubs the signed-in person already joined.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { useCommunityActivityFeed } from '@/features/community/hooks/useCommunityActivityFeed';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Spinner } from '@/shared/ui';

type Props = {
  clubs: { slug: string; name: string }[];
};

function preview(content: string): string {
  const text = content.replace(/\s+/g, ' ').trim();
  if (!text) return 'Shared an update';
  return text.length > 110 ? `${text.slice(0, 110)}…` : text;
}

/**
 * Tapping a row opens that club.
 */
export function CommunityActivityStrip({ clubs }: Props) {
  const theme = useTheme();
  const goRoot = useRootNavigate();
  const feed = useCommunityActivityFeed(clubs, clubs.length > 0);

  if (!clubs.length) {
    return null;
  }

  return (
    <View style={styles.root}>
      <AppText variant="label" weight="bold">
        Recent club activity
      </AppText>
      {feed.isLoading ? <Spinner size="small" /> : null}
      {!feed.isLoading && feed.posts.length === 0 ? (
        <AppText color="muted" variant="caption">
          No recent posts from your clubs.
        </AppText>
      ) : null}
      {feed.posts.map((post) => (
        <Pressable
          key={post.id}
          onPress={() => goRoot('ClubHome', { slug: post.clubSlug })}
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <AppText color="brand" numberOfLines={1} variant="caption" weight="semibold">
            {post.clubName}
          </AppText>
          <AppText numberOfLines={2} variant="caption">
            {preview(post.content)}
          </AppText>
          <AppText color="muted" numberOfLines={1} variant="caption">
            {post.author?.fullName || 'Member'}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: vs(8),
    marginBottom: vs(8),
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    gap: vs(3),
  },
});
