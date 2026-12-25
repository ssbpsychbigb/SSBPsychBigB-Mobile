/**
 * Hashtag discovery — posts matching `#tag` (same as web `/hashtags/:tag`).
 */

import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Hash } from 'lucide-react-native';

import type { RootStackParamList } from '@/app/navigation/types';
import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { FeedPostCard } from '@/features/feed/components/FeedPostCard';
import { FeedPostVideo, postVideoUri } from '@/features/feed/components/FeedPostVideo';
import { usePostCardActions } from '@/features/feed/hooks/usePostCardActions';
import {
  useHashtagFeedQuery,
  useTrendingHashtagsQuery,
} from '@/features/feed/hooks/usePostQueries';
import { toFeedCardPost } from '@/features/feed/lib/to-feed-card-post';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Button, SocialStackChrome, Spinner, usePullToRefresh } from '@/shared/ui';
import { showToast } from '@/shared/ui/toast';

type Props = NativeStackScreenProps<RootStackParamList, 'HashtagFeed'>;

/**
 * Infinite hashtag timeline with trending chips when the tag has no hits yet.
 */
export function HashtagFeedScreen({ navigation, route }: Props) {
  const theme = useTheme();
  const goRoot = useRootNavigate();
  const token = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const tag = decodeURIComponent(route.params.tag || '')
    .replace(/^#/, '')
    .trim()
    .toLowerCase();

  const feedQuery = useHashtagFeedQuery(tag, token);
  const trendingQuery = useTrendingHashtagsQuery(token);
  const items = useMemo(
    () => feedQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [feedQuery.data],
  );
  const actions = usePostCardActions(token, () => undefined);
  const refreshControl = usePullToRefresh(() => feedQuery.refetch());

  const openPost = (postId: string, openComments?: boolean) =>
    goRoot('PostDetail', { postId, openComments });

  const openProfile = (username?: string, name?: string) => {
    if (!username?.trim()) {
      showToast.error('Profile unavailable', 'This member has no public username yet.');
      return;
    }
    goRoot('MemberProfile', { username: username.trim(), name });
  };

  const openTag = (next: string) => {
    const clean = next.replace(/^#/, '').trim().toLowerCase();
    if (!clean || clean === tag) {
      return;
    }
    navigation.push('HashtagFeed', { tag: clean });
  };

  return (
    <SocialStackChrome
      onNearEnd={() => {
        if (feedQuery.hasNextPage && !feedQuery.isFetchingNextPage) {
          void feedQuery.fetchNextPage();
        }
      }}
      refreshControl={refreshControl}
      subtitle="Posts using this tag"
      title={`#${tag || 'tag'}`}>
      {trendingQuery.data?.items?.length ? (
        <View style={styles.trending}>
          {trendingQuery.data.items.slice(0, 8).map((row) => {
            const active = row.tag === tag;
            return (
              <Pressable
                accessibilityRole="button"
                key={row.tag}
                onPress={() => openTag(row.tag)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? theme.colors.primary
                      : theme.colors.background,
                    borderColor: active
                      ? theme.colors.primary
                      : theme.colors.border,
                  },
                ]}>
                <AppText
                  color={active ? 'inverse' : 'secondary'}
                  variant="caption"
                  weight="semibold">
                  #{row.tag}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {feedQuery.isPending ? <Spinner /> : null}

      {feedQuery.isError ? (
        <View
          style={[
            styles.empty,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
            },
          ]}>
          <AppText style={styles.center} variant="label">
            Could not load this hashtag
          </AppText>
          <Button fullWidth onPress={() => void feedQuery.refetch()} variant="secondary">
            Try again
          </Button>
        </View>
      ) : null}

      {!feedQuery.isPending && !feedQuery.isError && items.length === 0 ? (
        <View
          style={[
            styles.empty,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
            },
          ]}>
          <View style={[styles.icon, { backgroundColor: theme.colors.primaryMuted }]}>
            <Hash color={theme.colors.primary} size={ms(28)} />
          </View>
          <AppText style={styles.center} variant="subtitle" weight="bold">
            No posts for #{tag}
          </AppText>
          <AppText color="secondary" style={styles.center} variant="body">
            Try a trending tag above, or share a post with this hashtag.
          </AppText>
        </View>
      ) : null}

      {items.map((post) => {
        const isOwn = Boolean(user?.id && post.authorId === user.id);
        const hasVideo = Boolean(postVideoUri(post));
        return (
          <View key={post.id} style={styles.cardWrap}>
            <FeedPostCard
              liked={Boolean(post.viewerState?.liked)}
              mediaSlot={
                hasVideo ? (
                  <FeedPostVideo mode="tile" onPress={() => openPost(post.id)} post={post} />
                ) : undefined
              }
              onAuthorPress={() =>
                openProfile(post.author?.username, post.author?.fullName)
              }
              onComment={() => openPost(post.id, true)}
              onFollow={() => actions.toggleFollow(post.author?.id || post.authorId)}
              onHashtagPress={openTag}
              onMenu={() => openPost(post.id)}
              onOpen={() => openPost(post.id)}
              onReact={() => actions.toggleLike(post.id)}
              onSave={() => {
                if (!token) {
                  showToast.info('Join to save', 'Log in to bookmark posts.');
                  return;
                }
                actions.toggleSave(post.id);
              }}
              onShare={() => {
                if (!token) {
                  showToast.info('Join to share', 'Log in to share posts.');
                  return;
                }
                void actions.share(post.id);
              }}
              post={{ ...toFeedCardPost(post), isOwn }}
              saved={Boolean(post.viewerState?.bookmarked)}
            />
          </View>
        );
      })}

      {feedQuery.isFetchingNextPage ? <Spinner /> : null}
    </SocialStackChrome>
  );
}

const styles = StyleSheet.create({
  trending: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    marginBottom: vs(14),
  },
  chip: {
    paddingHorizontal: s(12),
    height: ms(32),
    borderRadius: ms(16),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    borderWidth: 1,
    borderRadius: ms(20),
    padding: ms(20),
    alignItems: 'center',
    gap: ms(10),
  },
  icon: {
    width: ms(64),
    height: ms(64),
    borderRadius: ms(32),
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  cardWrap: {
    marginBottom: vs(14),
  },
});
