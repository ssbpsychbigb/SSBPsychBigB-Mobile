/**
 * Immersive article reader — cover, hierarchy, calm body, related rail.
 */

import { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Bookmark, Share2 } from 'lucide-react-native';
import { Share } from 'react-native';
import { WebView } from 'react-native-webview';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';

import type { RootStackParamList } from '@/app/navigation/types';
import { JoinToContinueSheet } from '@/features/auth/components/JoinToContinueSheet';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { NewsArticleCard } from '@/features/news/components/NewsArticleCard';
import {
  useNewsArticleQuery,
  useNewsBookmarkMutation,
  useNewsTopStoriesQuery,
} from '@/features/news/hooks/useNewsQueries';
import { newsTimeLabel } from '@/features/news/lib/news-format';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { fontSize, lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AppText, SocialStackChrome, Spinner } from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

type Props = NativeStackScreenProps<RootStackParamList, 'NewsArticle'>;

/**
 * Focused reading canvas — image first, then calm typography.
 */
export function NewsArticleScreen({ navigation, route }: Props) {
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const token = useAuthStore((state) => state.accessToken);
  const { slug } = route.params;
  const articleQuery = useNewsArticleQuery(slug);
  const topStoriesQuery = useNewsTopStoriesQuery();
  const bookmark = useNewsBookmarkMutation();
  const [gateOpen, setGateOpen] = useState(false);
  const [webHeight, setWebHeight] = useState(vs(240));

  const article = articleQuery.data?.article;
  const related = articleQuery.data?.related ?? [];
  const topStories = (topStoriesQuery.data?.items ?? [])
    .filter((item) => item.slug !== slug)
    .slice(0, 5);
  const moreToRead = related
    .filter(
      (item) =>
        item.slug !== slug &&
        !topStories.some((row) => row.id === item.id),
    )
    .slice(0, 4);
  const cover = resolveUploadUrl(article?.coverPhotoPath);
  const coverWidth = width - s(32);

  const html = useMemo(() => {
    const body = article?.bodyHtml || `<p>${article?.dek || ''}</p>`;
    const text = theme.colors.text;
    const muted = theme.colors.textSecondary;
    const bg = theme.colors.background;
    const brand = theme.colors.primary;
    const border = theme.colors.border;
    return `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>
  :root { color-scheme: ${theme.mode}; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    padding: 4px 0 8px;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    font-size: 17px;
    line-height: 1.65;
    letter-spacing: -0.01em;
    color: ${text};
    background: ${bg};
    -webkit-text-size-adjust: 100%;
  }
  p { margin: 0 0 1.15em; }
  p:last-child { margin-bottom: 0; }
  h2, h3 {
    margin: 1.4em 0 0.55em;
    line-height: 1.25;
    letter-spacing: -0.02em;
    font-weight: 700;
  }
  h2 { font-size: 1.35em; }
  h3 { font-size: 1.15em; }
  a { color: ${brand}; text-decoration: none; font-weight: 600; }
  ul, ol { padding-left: 1.2em; margin: 0 0 1.1em; }
  li { margin-bottom: 0.4em; }
  blockquote {
    margin: 1.3em 0;
    padding: 0.2em 0 0.2em 1em;
    border-left: 3px solid ${brand};
    color: ${muted};
    font-style: italic;
  }
  img {
    max-width: 100%;
    height: auto;
    display: block;
    margin: 1.2em 0;
    border-radius: 12px;
  }
  figcaption, .caption {
    color: ${muted};
    font-size: 13px;
    line-height: 1.4;
    margin-top: -0.6em;
    margin-bottom: 1.2em;
  }
  hr {
    border: none;
    border-top: 1px solid ${border};
    margin: 1.6em 0;
  }
</style></head><body>${body}
<script>
  function postH() {
    var h = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
    window.ReactNativeWebView.postMessage(String(h));
  }
  postH();
  setTimeout(postH, 120);
  setTimeout(postH, 400);
</script>
</body></html>`;
  }, [article?.bodyHtml, article?.dek, theme]);

  const onBookmark = () => {
    if (!article) return;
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

  const onShare = async () => {
    if (!article) return;
    try {
      await Share.share({
        message: `${article.title}\n\nRead on BIGB News`,
        title: article.title,
      });
    } catch {
      // user cancelled
    }
  };

  return (
    <>
      <SocialStackChrome
        rightSlot={
          article ? (
            <View style={styles.actions}>
              <Pressable
                accessibilityLabel="Share story"
                hitSlop={ms(8)}
                onPress={() => void onShare()}
                style={[
                  styles.iconBtn,
                  {
                    borderColor: theme.colors.border,
                    backgroundColor: theme.colors.background,
                  },
                ]}>
                <Share2 color={theme.colors.text} size={ms(17)} strokeWidth={2} />
              </Pressable>
              <Pressable
                accessibilityLabel="Save story"
                hitSlop={ms(8)}
                onPress={onBookmark}
                style={[
                  styles.iconBtn,
                  {
                    borderColor: theme.colors.border,
                    backgroundColor: theme.colors.background,
                  },
                ]}>
                <Bookmark
                  color={
                    article.bookmarked
                      ? theme.colors.primary
                      : theme.colors.text
                  }
                  fill={
                    article.bookmarked ? theme.colors.primary : 'transparent'
                  }
                  size={ms(17)}
                />
              </Pressable>
            </View>
          ) : null
        }
        subtitle={article?.categoryLabel || 'Story'}
        title="Article">
        {articleQuery.isLoading ? (
          <Spinner label="Opening story" />
        ) : !article ? (
          <View style={styles.missing}>
            <AppText variant="label" weight="bold">
              Story not available
            </AppText>
            <AppText color="secondary" variant="caption">
              It may have been unpublished.
            </AppText>
          </View>
        ) : (
          <Animated.View entering={FadeIn.duration(320)}>
            {cover ? (
              <Animated.View entering={FadeInUp.duration(480)}>
                <Image
                  source={{ uri: cover }}
                  style={[styles.cover, { width: coverWidth }]}
                />
              </Animated.View>
            ) : null}

            <AppText color="brand" style={styles.kicker} weight="bold">
              {(article.categoryLabel || article.category).toUpperCase()}
            </AppText>

            <AppText style={styles.headline} weight="bold">
              {article.title}
            </AppText>

            {article.dek ? (
              <AppText color="secondary" style={styles.dek}>
                {article.dek}
              </AppText>
            ) : null}

            <View style={[styles.byline, { borderColor: theme.colors.border }]}>
              <View style={styles.bylineCopy}>
                {article.byline ? (
                  <AppText variant="caption" weight="semibold">
                    {article.byline}
                  </AppText>
                ) : article.sourceName ? (
                  <AppText variant="caption" weight="semibold">
                    {article.sourceName}
                  </AppText>
                ) : (
                  <AppText variant="caption" weight="semibold">
                    BIGB News
                  </AppText>
                )}
                <AppText color="muted" variant="caption">
                  {[
                    newsTimeLabel(article.publishedAt),
                    article.readTimeMin
                      ? `${article.readTimeMin} min read`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </AppText>
              </View>
            </View>

            <WebView
              originWhitelist={['*']}
              scrollEnabled={false}
              source={{ html }}
              style={{
                height: webHeight,
                backgroundColor: 'transparent',
                marginTop: vs(8),
              }}
              onMessage={(event) => {
                const next = Number(event.nativeEvent.data);
                if (Number.isFinite(next) && next > 0) {
                  setWebHeight(Math.max(vs(120), next + 8));
                }
              }}
            />

            {topStories.length ? (
              <View
                style={[
                  styles.related,
                  { borderTopColor: theme.colors.border },
                ]}>
                <AppText style={styles.relatedTitle} weight="bold">
                  Top stories
                </AppText>
                {topStories.map((item, index) => (
                  <NewsArticleCard
                    key={item.id}
                    article={item}
                    index={index}
                    onPress={() =>
                      navigation.push('NewsArticle', { slug: item.slug })
                    }
                  />
                ))}
              </View>
            ) : null}

            {moreToRead.length ? (
              <View
                style={[
                  styles.related,
                  { borderTopColor: theme.colors.border },
                ]}>
                <AppText style={styles.relatedTitle} weight="bold">
                  More to read
                </AppText>
                {moreToRead.map((item, index) => (
                  <NewsArticleCard
                    key={item.id}
                    article={item}
                    index={index}
                    onPress={() =>
                      navigation.push('NewsArticle', { slug: item.slug })
                    }
                  />
                ))}
              </View>
            ) : null}
          </Animated.View>
        )}
      </SocialStackChrome>

      <JoinToContinueSheet
        message="Sign in to save this story to your account."
        onClose={() => setGateOpen(false)}
        title="Join to save"
        visible={gateOpen}
      />
    </>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
  },
  iconBtn: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(19),
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cover: {
    height: vs(240),
    borderRadius: ms(18),
    marginBottom: vs(18),
  },
  kicker: {
    fontSize: fontSize(12),
    letterSpacing: 0.8,
    marginBottom: vs(10),
  },
  headline: {
    fontSize: fontSize(28),
    lineHeight: lineHeight(28, 1.18),
    letterSpacing: -0.5,
    marginBottom: vs(12),
    fontFamily: resolveFontFamily('bold'),
  },
  dek: {
    fontSize: fontSize(17),
    lineHeight: lineHeight(17, 1.45),
    marginBottom: vs(16),
  },
  byline: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: vs(16),
    marginBottom: vs(4),
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  bylineCopy: {
    gap: vs(2),
  },
  related: {
    marginTop: vs(28),
    paddingTop: vs(20),
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  relatedTitle: {
    fontSize: fontSize(22),
    lineHeight: lineHeight(22, 1.15),
    letterSpacing: -0.3,
    marginBottom: vs(4),
  },
  missing: {
    alignItems: 'center',
    paddingVertical: vs(48),
    gap: ms(8),
  },
});
