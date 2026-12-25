/**
 * News hub — editorial magazine feed (Apple News / Insider patterns).
 */

import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Newspaper } from 'lucide-react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { RootStackParamList } from '@/app/navigation/types';
import { JoinToContinueSheet } from '@/features/auth/components/JoinToContinueSheet';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { NewsArticleCard } from '@/features/news/components/NewsArticleCard';
import {
  useNewsBookmarkMutation,
  useNewsBreakingQuery,
  useNewsHubQuery,
  useNewsTagCatalogQuery,
  useNewsTopStoriesQuery,
  useNewsTrendingQuery,
} from '@/features/news/hooks/useNewsQueries';
import {
  NEWS_CATEGORIES,
  NEWS_CATEGORY_LABELS,
  type NewsArticle,
  type NewsTab,
} from '@/features/news/types/news.types';
import { fontSize, lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import {
  AppText,
  SocialStackChrome,
  Spinner,
  usePullToRefresh,
} from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

type Props = NativeStackScreenProps<RootStackParamList, 'News'>;

const TABS: Array<{ id: NewsTab; label: string }> = [
  { id: 'latest', label: 'Latest' },
  { id: 'for-you', label: 'For You' },
  { id: 'following', label: 'Following' },
  { id: 'explore', label: 'Explore' },
];

function articleHasTag(article: NewsArticle, tag: string): boolean {
  const needle = tag.trim().toLowerCase();
  if (!needle) {
    return false;
  }
  return (article.tags || []).some((item) => item.toLowerCase() === needle);
}

function todayLabel(): string {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

/**
 * Clean editorial hub: one hero, underline tabs, quiet categories, scanable list.
 */
export function NewsHubScreen({ navigation }: Props) {
  const theme = useTheme();
  const token = useAuthStore((state) => state.accessToken);
  const [tab, setTab] = useState<NewsTab>('latest');
  const [category, setCategory] = useState('');
  const [tag, setTag] = useState('');
  const [gateOpen, setGateOpen] = useState(false);
  const [gateCopy, setGateCopy] = useState({
    title: 'Join to save news',
    message: 'Sign in to save defence and current-affairs stories.',
  });

  const hub = useNewsHubQuery(tab, category);
  const breaking = useNewsBreakingQuery();
  const top = useNewsTopStoriesQuery();
  const trending = useNewsTrendingQuery();
  const tagCatalog = useNewsTagCatalogQuery(Boolean(tag));
  const bookmark = useNewsBookmarkMutation();

  const items = useMemo(
    () => hub.data?.pages.flatMap((page) => page.items) ?? [],
    [hub.data],
  );
  const emptyReason = hub.data?.pages[0]?.emptyReason;
  const followingQuiet = tab === 'following' && Boolean(emptyReason);
  const taggedCatalog = useMemo(() => {
    const seen = new Set<string>();
    const rows: NewsArticle[] = [];
    for (const article of [
      ...(top.data?.items ?? []),
      ...(hub.data?.pages[0]?.featured ? [hub.data.pages[0].featured] : []),
      ...(tagCatalog.data?.items ?? []),
      ...items,
    ]) {
      if (!article || seen.has(article.id)) {
        continue;
      }
      seen.add(article.id);
      rows.push(article);
    }
    return rows;
  }, [hub.data, items, tagCatalog.data, top.data]);
  const taggedItems = tag
    ? taggedCatalog.filter((article) => articleHasTag(article, tag))
    : [];
  const featured = followingQuiet
    ? null
    : tag
      ? taggedItems[0] || null
      : hub.data?.pages[0]?.featured ||
        (tab === 'following' ? null : top.data?.items?.[0]) ||
        items[0] ||
        null;
  const breakingItems = breaking.data?.items ?? [];
  const sourceItems = tag ? taggedItems : items;
  const listItems = featured
    ? sourceItems.filter((row) => row.id !== featured.id)
    : sourceItems;
  const trendingTags = trending.data?.tags ?? [];

  const refreshControl = usePullToRefresh(() =>
    Promise.all([
      hub.refetch(),
      breaking.refetch(),
      top.refetch(),
      trending.refetch(),
    ]),
  );

  const openArticle = (article: NewsArticle) => {
    navigation.navigate('NewsArticle', { slug: article.slug });
  };

  const onBookmark = (article: NewsArticle) => {
    if (!token) {
      setGateCopy({
        title: 'Join to save news',
        message: 'Sign in to save defence and current-affairs stories.',
      });
      setGateOpen(true);
      return;
    }
    bookmark.mutate(article.id, {
      onSuccess: (result) =>
        showToast.success(result.bookmarked ? 'Saved' : 'Removed from saved'),
      onError: (error) => showErrorToast(error, 'Could not save'),
    });
  };

  return (
    <>
      <SocialStackChrome
        onNearEnd={() => {
          if (hub.hasNextPage && !hub.isFetchingNextPage) {
            void hub.fetchNextPage();
          }
        }}
        refreshControl={refreshControl}
        subtitle={todayLabel()}
        title="News">
        {breakingItems.length ? (
          <Animated.View entering={FadeIn.duration(360)}>
            <Pressable
              onPress={() => openArticle(breakingItems[0]!)}
              style={[
                styles.ticker,
                { borderColor: theme.colors.border },
              ]}>
              <View
                style={[
                  styles.tickerBadge,
                  { backgroundColor: theme.colors.danger },
                ]}>
                <View style={styles.tickerDot} />
                <AppText color="inverse" variant="caption" weight="bold">
                  BREAKING
                </AppText>
              </View>
              <AppText
                numberOfLines={1}
                style={styles.tickerTitle}
                variant="caption"
                weight="semibold">
                {breakingItems[0]?.title}
              </AppText>
            </Pressable>
          </Animated.View>
        ) : null}

        <ScrollView
          contentContainerStyle={styles.tabs}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={[styles.tabsRail, { borderBottomColor: theme.colors.border }]}>
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  setTab(item.id);
                  setTag('');
                }}
                style={styles.tab}>
                <AppText
                  color={active ? 'primary' : 'muted'}
                  style={styles.tabLabel}
                  weight={active ? 'bold' : 'medium'}>
                  {item.label}
                </AppText>
                <View
                  style={[
                    styles.tabUnderline,
                    {
                      backgroundColor: active
                        ? theme.colors.primary
                        : 'transparent',
                    },
                  ]}
                />
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView
          contentContainerStyle={styles.topics}
          horizontal
          showsHorizontalScrollIndicator={false}>
          <TopicChip
            active={!category}
            label="All"
            onPress={() => setCategory('')}
          />
          {NEWS_CATEGORIES.map((value) => (
            <TopicChip
              key={value}
              active={category === value}
              label={NEWS_CATEGORY_LABELS[value]}
              onPress={() => {
                setCategory(value);
                setTag('');
              }}
            />
          ))}
        </ScrollView>

        {trendingTags.length ? (
          <View style={styles.trendBlock}>
            <AppText color="muted" style={styles.trendKicker} weight="semibold">
              Trending
            </AppText>
            <ScrollView
              contentContainerStyle={styles.trendRow}
              horizontal
              showsHorizontalScrollIndicator={false}>
              {trendingTags.map((row) => {
                const active = tag.toLowerCase() === row.tag.toLowerCase();
                return (
                  <Pressable
                    key={row.tag}
                    onPress={() =>
                      setTag((current) =>
                        current.toLowerCase() === row.tag.toLowerCase()
                          ? ''
                          : row.tag,
                      )
                    }
                    style={[
                      styles.trendChip,
                      {
                        backgroundColor: active
                          ? theme.colors.primary
                          : theme.colors.surface,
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
            </ScrollView>
          </View>
        ) : null}

        {hub.isLoading && !hub.data ? (
          <Spinner label="Loading news" />
        ) : followingQuiet ? (
          <View style={styles.empty}>
            <View
              style={[
                styles.emptyIcon,
                { backgroundColor: theme.colors.primaryMuted },
              ]}>
              <Newspaper color={theme.colors.primary} size={ms(28)} />
            </View>
            <AppText style={styles.emptyTitle} weight="bold">
              {emptyReason === 'login'
                ? 'Sign in to follow desks'
                : 'Bookmark a story to follow'}
            </AppText>
            <AppText
              color="secondary"
              style={styles.emptyCopy}
              variant="caption">
              {emptyReason === 'login'
                ? 'Following shows desks from stories you save. Sign in, then bookmark a story.'
                : 'Bookmark articles to follow this desk. Saved stories collect here.'}
            </AppText>
            {emptyReason === 'login' ? (
              <Pressable
                onPress={() => {
                  setGateCopy({
                    title: 'Join to follow news',
                    message:
                      'Sign in, then bookmark a story to follow that desk.',
                  });
                  setGateOpen(true);
                }}
                style={[
                  styles.emptyCta,
                  { backgroundColor: theme.colors.primary },
                ]}>
                <AppText color="inverse" variant="caption" weight="semibold">
                  Sign in
                </AppText>
              </Pressable>
            ) : null}
          </View>
        ) : tag && !taggedItems.length ? (
          <View style={styles.empty}>
            <AppText style={styles.emptyTitle} weight="bold">
              No stories for #{tag}
            </AppText>
            <AppText
              color="secondary"
              style={styles.emptyCopy}
              variant="caption">
              Try another trending tag, or clear this one to see the full desk.
            </AppText>
          </View>
        ) : !featured && !listItems.length ? (
          <View style={styles.empty}>
            <View
              style={[
                styles.emptyIcon,
                { backgroundColor: theme.colors.primaryMuted },
              ]}>
              <Newspaper color={theme.colors.primary} size={ms(28)} />
            </View>
            <AppText style={styles.emptyTitle} weight="bold">
              Desk is quiet
            </AppText>
            <AppText
              color="secondary"
              style={styles.emptyCopy}
              variant="caption">
              New defence and current-affairs stories will land here. Pull to
              refresh.
            </AppText>
          </View>
        ) : (
          <View>
            {featured ? (
              <NewsArticleCard
                article={featured}
                featured
                onPress={() => openArticle(featured)}
              />
            ) : null}

            {listItems.length ? (
              <AppText style={styles.section} weight="bold">
                {tag
                  ? `Stories tagged #${tag}`
                  : tab === 'for-you'
                    ? 'For you'
                    : tab === 'following'
                      ? 'Following'
                      : tab === 'explore'
                        ? 'Explore'
                        : 'Top stories'}
              </AppText>
            ) : null}

            {listItems.map((item, index) => (
              <NewsArticleCard
                key={item.id}
                article={item}
                index={index}
                onBookmark={() => onBookmark(item)}
                onPress={() => openArticle(item)}
              />
            ))}

            {hub.isFetchingNextPage ? (
              <AppText color="muted" style={styles.more} variant="caption">
                Loading more…
              </AppText>
            ) : null}
          </View>
        )}
      </SocialStackChrome>

      <JoinToContinueSheet
        message={gateCopy.message}
        onClose={() => setGateOpen(false)}
        title={gateCopy.title}
        visible={gateOpen}
      />
    </>
  );
}

function TopicChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} style={styles.topicHit}>
      <AppText
        color={active ? 'primary' : 'muted'}
        style={styles.topicLabel}
        weight={active ? 'bold' : 'medium'}>
        {label}
      </AppText>
      {active ? (
        <View
          style={[styles.topicDot, { backgroundColor: theme.colors.primary }]}
        />
      ) : (
        <View style={styles.topicDotSpacer} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  ticker: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
    paddingVertical: vs(10),
    marginBottom: vs(6),
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tickerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(5),
    paddingHorizontal: s(8),
    paddingVertical: vs(4),
    borderRadius: ms(4),
  },
  tickerDot: {
    width: ms(5),
    height: ms(5),
    borderRadius: ms(2.5),
    backgroundColor: '#FFFFFF',
  },
  tickerTitle: {
    flex: 1,
  },
  tabsRail: {
    marginTop: vs(4),
    marginBottom: vs(10),
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabs: {
    flexDirection: 'row',
    gap: s(18),
    paddingRight: s(28),
  },
  tab: {
    paddingBottom: vs(10),
  },
  tabLabel: {
    fontSize: fontSize(16),
    lineHeight: lineHeight(16, 1.2),
  },
  tabUnderline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -1,
    height: 2,
    borderRadius: 1,
  },
  topics: {
    gap: s(18),
    paddingBottom: vs(14),
    paddingRight: s(20),
  },
  topicHit: {
    alignItems: 'center',
    gap: vs(4),
  },
  topicLabel: {
    fontSize: fontSize(13),
  },
  topicDot: {
    width: ms(4),
    height: ms(4),
    borderRadius: ms(2),
  },
  topicDotSpacer: {
    width: ms(4),
    height: ms(4),
  },
  section: {
    fontSize: fontSize(22),
    lineHeight: lineHeight(22, 1.15),
    letterSpacing: -0.3,
    marginTop: vs(10),
    marginBottom: vs(4),
  },
  empty: {
    alignItems: 'center',
    paddingVertical: vs(56),
    gap: ms(10),
  },
  emptyIcon: {
    width: ms(64),
    height: ms(64),
    borderRadius: ms(32),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(4),
  },
  emptyTitle: {
    textAlign: 'center',
    fontSize: fontSize(20),
  },
  emptyCopy: {
    textAlign: 'center',
    maxWidth: s(280),
    lineHeight: lineHeight(13, 1.45),
  },
  more: {
    textAlign: 'center',
    paddingVertical: vs(16),
  },
  trendBlock: {
    marginBottom: vs(12),
    gap: vs(8),
  },
  trendKicker: {
    fontSize: fontSize(11),
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  trendRow: {
    gap: s(8),
    paddingRight: s(20),
  },
  trendChip: {
    minHeight: ms(34),
    paddingHorizontal: s(12),
    paddingVertical: vs(7),
    borderRadius: ms(999),
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  emptyCta: {
    marginTop: vs(8),
    minHeight: ms(40),
    paddingHorizontal: s(18),
    borderRadius: ms(999),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
