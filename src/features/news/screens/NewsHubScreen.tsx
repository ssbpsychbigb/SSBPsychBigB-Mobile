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
  useNewsTopStoriesQuery,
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
  { id: 'explore', label: 'Explore' },
];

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
  const [gateOpen, setGateOpen] = useState(false);

  const hub = useNewsHubQuery(tab, category);
  const breaking = useNewsBreakingQuery();
  const top = useNewsTopStoriesQuery();
  const bookmark = useNewsBookmarkMutation();

  const items = useMemo(
    () => hub.data?.pages.flatMap((page) => page.items) ?? [],
    [hub.data],
  );
  const featured =
    hub.data?.pages[0]?.featured ||
    top.data?.items?.[0] ||
    items[0] ||
    null;
  const breakingItems = breaking.data?.items ?? [];
  const listItems = featured
    ? items.filter((row) => row.id !== featured.id)
    : items;

  const refreshControl = usePullToRefresh(() =>
    Promise.all([hub.refetch(), breaking.refetch(), top.refetch()]),
  );

  const openArticle = (article: NewsArticle) => {
    navigation.navigate('NewsArticle', { slug: article.slug });
  };

  const onBookmark = (article: NewsArticle) => {
    if (!token) {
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

        <View style={[styles.tabs, { borderBottomColor: theme.colors.border }]}>
          {TABS.map((item) => {
            const active = tab === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setTab(item.id)}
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
        </View>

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
              onPress={() => setCategory(value)}
            />
          ))}
        </ScrollView>

        {hub.isLoading && !hub.data ? (
          <Spinner label="Loading news" />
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
                {tab === 'for-you'
                  ? 'For you'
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
        message="Sign in to save defence and current-affairs stories."
        onClose={() => setGateOpen(false)}
        title="Join to save news"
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
  tabs: {
    flexDirection: 'row',
    gap: s(22),
    marginTop: vs(4),
    marginBottom: vs(10),
    borderBottomWidth: StyleSheet.hairlineWidth,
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
    paddingRight: s(8),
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
});
