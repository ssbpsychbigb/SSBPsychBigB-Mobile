/**
 * Saved library — posts, clips, news, and courses with search and sort.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect, useRoute, type RouteProp } from '@react-navigation/native';
import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { Bookmark, Search } from 'lucide-react-native';

import type { RootStackParamList } from '@/app/navigation/types';
import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { SavedLibraryRow } from '@/features/bookmark/components/SavedLibraryRow';
import {
  savedLibraryKeys,
  useSavedLibraryQuery,
} from '@/features/bookmark/hooks/useSavedLibraryQuery';
import {
  filterSavedItems,
  isSavedKindFilter,
  SAVED_KINDS,
  SAVED_SORT_OPTIONS,
  SAVED_TAB_LABELS,
  type SavedKindFilter,
  type SavedLibraryItem,
  type SavedSort,
} from '@/features/bookmark/lib/saved-library';
import { useOpenAuth } from '@/features/auth/hooks/useOpenAuth';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { FeedPostCard } from '@/features/feed/components/FeedPostCard';
import { FeedPostVideo, postVideoUri } from '@/features/feed/components/FeedPostVideo';
import { usePostCardActions } from '@/features/feed/hooks/usePostCardActions';
import { bookmarkKeys } from '@/features/feed/hooks/usePostQueries';
import { toFeedCardPost } from '@/features/feed/lib/to-feed-card-post';
import type { FeedPage, FeedPost } from '@/features/feed/types/feed.types';
import { CourseSavedCard } from '@/features/learn/components/CourseSavedCard';
import { NewsArticleCard } from '@/features/news/components/NewsArticleCard';
import { useNewsBookmarkMutation } from '@/features/news/hooks/useNewsQueries';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { fontSize, ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Button, SocialStackChrome, Spinner, usePullToRefresh } from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

/**
 * Bookmarks opened from Profile, My Space, or Learn wishlist.
 */
export function BookmarkScreen() {
  const theme = useTheme();
  const accessToken = useAuthStore((state) => state.accessToken);
  const openRegister = useOpenAuth('Register');
  const openLogin = useOpenAuth('Login');

  if (!accessToken) {
    return (
      <SocialStackChrome subtitle="Your private library" title="Saved">
        <View
          style={[
            styles.guest,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
            },
          ]}>
          <View style={[styles.icon, { backgroundColor: theme.colors.primaryMuted }]}>
            <Bookmark color={theme.colors.primary} size={ms(28)} />
          </View>
          <AppText style={styles.center} variant="subtitle" weight="bold">
            Save what matters
          </AppText>
          <AppText color="secondary" style={styles.center} variant="body">
            Bookmark posts, clips, news, and courses after you join. They stay here until you unsave them.
          </AppText>
          <Button fullWidth onPress={openRegister}>
            Join BIGB
          </Button>
          <Button fullWidth onPress={openLogin} variant="secondary">
            Log in
          </Button>
        </View>
      </SocialStackChrome>
    );
  }

  return <SavedLibrary token={accessToken} />;
}

function SavedLibrary({ token }: { token: string }) {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const goRoot = useRootNavigate();
  const route = useRoute<RouteProp<RootStackParamList, 'Bookmarks'>>();
  const user = useAuthStore((state) => state.user);
  const initialTab = isSavedKindFilter(route.params?.tab) ? route.params.tab : 'all';
  const [tab, setTab] = useState<SavedKindFilter>(initialTab);
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SavedSort>('newest');
  const library = useSavedLibraryQuery(token);
  const newsBookmark = useNewsBookmarkMutation();

  useEffect(() => {
    if (isSavedKindFilter(route.params?.tab)) {
      setTab(route.params.tab);
    }
  }, [route.params?.tab]);

  useFocusEffect(
    useCallback(() => {
      void library.refetch();
    }, [library.refetch]),
  );

  const items = useMemo(
    () => filterSavedItems(library.data ?? [], tab, query, sort),
    [library.data, query, sort, tab],
  );

  const patchPost = (postId: string, updater: (post: FeedPost) => FeedPost) => {
    queryClient.setQueryData<SavedLibraryItem[]>(savedLibraryKeys.list(token), (current) => {
      if (!current) {
        return current;
      }
      return current
        .map((item) =>
          item.post?.id === postId
            ? { ...item, post: updater(item.post) }
            : item,
        )
        .filter((item) => item.post?.viewerState?.bookmarked !== false || !item.post);
    });
    queryClient.setQueryData<InfiniteData<FeedPage>>(bookmarkKeys.list(token), (current) => {
      if (!current) {
        return current;
      }
      return {
        ...current,
        pages: current.pages.map((page) => ({
          ...page,
          items: page.items
            .map((item) => (item.id === postId ? updater(item) : item))
            .filter((item) => item.viewerState?.bookmarked !== false),
        })),
      };
    });
  };
  const actions = usePostCardActions(token, patchPost);
  const refreshControl = usePullToRefresh(() => library.refetch());

  const openItem = (item: SavedLibraryItem) => {
    if (item.post) {
      goRoot('PostDetail', { postId: item.post.id });
      return;
    }
    if (item.article) {
      goRoot('NewsArticle', { slug: item.article.slug });
      return;
    }
    if (item.course) {
      goRoot('CourseDetail', { slug: item.course.slug });
    }
  };

  const openProfile = (username?: string, name?: string) => {
    if (!username?.trim()) {
      showToast.error('Profile unavailable', 'This member has no public username yet.');
      return;
    }
    goRoot('MemberProfile', { username: username.trim(), name });
  };

  const emptyTitle = query.trim()
    ? 'No saved items match your search'
    : tab === 'all'
      ? 'Nothing saved yet'
      : `No saved ${SAVED_TAB_LABELS[tab].toLowerCase()} yet`;

  return (
    <SocialStackChrome
      refreshControl={refreshControl}
      subtitle="Posts, clips, news, and courses"
      title="Saved">
      <View style={styles.body}>
        <View
          style={[
            styles.search,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <Search color={theme.colors.textMuted} size={ms(16)} strokeWidth={2.1} />
          <TextInput
            accessibilityLabel="Search saved items"
            onChangeText={setQuery}
            placeholder="Search saved items"
            placeholderTextColor={theme.colors.textMuted}
            returnKeyType="search"
            style={[
              styles.searchInput,
              {
                color: theme.colors.text,
                fontFamily: resolveFontFamily('regular'),
              },
            ]}
            value={query}
          />
        </View>

        <View style={styles.tabs}>
          {SAVED_KINDS.map((key) => {
            const active = tab === key;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                key={key}
                onPress={() => setTab(key)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.background,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                  },
                ]}>
                <AppText
                  color={active ? 'inverse' : 'secondary'}
                  numberOfLines={1}
                  variant="caption"
                  weight="semibold">
                  {SAVED_TAB_LABELS[key]}
                </AppText>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.sortRow}>
          <AppText color="muted" variant="caption">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </AppText>
          <View style={styles.sortChips}>
            {SAVED_SORT_OPTIONS.map((option) => {
              const active = sort === option.value;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  key={option.value}
                  onPress={() => setSort(option.value)}
                  style={[
                    styles.sortChip,
                    {
                      backgroundColor: active ? theme.colors.primaryMuted : 'transparent',
                    },
                  ]}>
                  <AppText
                    color={active ? 'brand' : 'secondary'}
                    variant="caption"
                    weight="semibold">
                    {option.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {library.isPending ? <Spinner /> : null}

        {library.isError ? (
          <View
            style={[
              styles.guest,
              { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
            ]}>
            <AppText style={styles.center} variant="label">
              Could not load your saved items
            </AppText>
            <Button fullWidth onPress={() => void library.refetch()} variant="secondary">
              Try again
            </Button>
          </View>
        ) : null}

        {!library.isPending && !library.isError && items.length === 0 ? (
          <View
            style={[
              styles.guest,
              { backgroundColor: theme.colors.background, borderColor: theme.colors.border },
            ]}>
            <View style={[styles.icon, { backgroundColor: theme.colors.primaryMuted }]}>
              <Bookmark color={theme.colors.primary} size={ms(28)} />
            </View>
            <AppText style={styles.center} variant="subtitle" weight="bold">
              {emptyTitle}
            </AppText>
            <AppText color="secondary" style={styles.center} variant="body">
              Save a post, clip, news story, or course and it will show up here.
            </AppText>
          </View>
        ) : null}

        {items.map((item) => {
          if ((tab === 'posts' || tab === 'clips') && item.post) {
            const post = item.post;
            const isOwn = Boolean(user?.id && post.authorId === user.id);
            const hasVideo = Boolean(postVideoUri(post));
            return (
              <View key={item.id} style={styles.cardWrap}>
                <FeedPostCard
                  liked={Boolean(post.viewerState?.liked)}
                  mediaSlot={
                    hasVideo ? (
                      <FeedPostVideo
                        mode="tile"
                        onPress={() => goRoot('PostDetail', { postId: post.id })}
                        post={post}
                      />
                    ) : undefined
                  }
                  onAuthorPress={() => openProfile(post.author?.username, post.author?.fullName)}
                  onComment={() => goRoot('PostDetail', { postId: post.id, openComments: true })}
                  onFollow={() => actions.toggleFollow(post.author?.id || post.authorId)}
                  onMenu={() => goRoot('PostDetail', { postId: post.id })}
                  onOpen={() => goRoot('PostDetail', { postId: post.id })}
                  onReact={() => actions.toggleLike(post.id)}
                  onSave={() => actions.toggleSave(post.id)}
                  onShare={() => void actions.share(post.id)}
                  post={{ ...toFeedCardPost(post), isOwn }}
                  saved={Boolean(post.viewerState?.bookmarked)}
                />
              </View>
            );
          }

          if (tab === 'news' && item.article) {
            return (
              <NewsArticleCard
                article={item.article}
                key={item.id}
                onBookmark={() => {
                  newsBookmark.mutate(item.article!.id, {
                    onSuccess: () => {
                      void queryClient.invalidateQueries({ queryKey: savedLibraryKeys.all });
                    },
                    onError: (error) =>
                      showErrorToast(error, 'Could not update this save.', 'Saved'),
                  });
                }}
                onPress={() => goRoot('NewsArticle', { slug: item.article!.slug })}
              />
            );
          }

          if (tab === 'courses' && item.course) {
            return (
              <CourseSavedCard
                course={{ ...item.course, wishlisted: true }}
                key={item.id}
                onPress={() => goRoot('CourseDetail', { slug: item.course!.slug })}
              />
            );
          }

          return (
            <SavedLibraryRow item={item} key={item.id} onPress={() => openItem(item)} />
          );
        })}
      </View>
    </SocialStackChrome>
  );
}

const styles = StyleSheet.create({
  body: {
    gap: vs(12),
    paddingBottom: vs(8),
  },
  guest: {
    borderWidth: StyleSheet.hairlineWidth,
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
    marginBottom: vs(4),
  },
  center: {
    textAlign: 'center',
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(8),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(999),
    paddingHorizontal: s(14),
    minHeight: vs(48),
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: fontSize(14),
    paddingVertical: vs(10),
  },
  tabs: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    paddingVertical: vs(2),
  },
  chip: {
    paddingHorizontal: s(12),
    minHeight: ms(36),
    paddingVertical: vs(6),
    borderRadius: ms(18),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 0,
    flexShrink: 0,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: ms(8),
    flexWrap: 'wrap',
  },
  sortChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(4),
  },
  sortChip: {
    borderRadius: ms(999),
    paddingHorizontal: s(8),
    paddingVertical: vs(5),
  },
  cardWrap: {
    marginBottom: vs(2),
  },
});
