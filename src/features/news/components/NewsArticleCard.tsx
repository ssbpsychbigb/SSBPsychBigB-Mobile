/**
 * Editorial news tiles — Apple News–style featured + scanable rows.
 */

import { Image, Pressable, StyleSheet, View } from 'react-native';
import { Bookmark } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { newsTimeLabel } from '@/features/news/lib/news-format';
import type { NewsArticle } from '@/features/news/types/news.types';
import { fontSize, lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type NewsArticleCardProps = {
  article: NewsArticle;
  featured?: boolean;
  index?: number;
  onPress: () => void;
  onBookmark?: () => void;
};

/**
 * Featured = immersive cover + headline; otherwise title-led row with thumb.
 */
export function NewsArticleCard({
  article,
  featured,
  index = 0,
  onPress,
  onBookmark,
}: NewsArticleCardProps) {
  const theme = useTheme();
  const cover = resolveUploadUrl(article.coverPhotoPath);
  const category = article.categoryLabel || article.category;
  const time = newsTimeLabel(article.publishedAt);
  const read = article.readTimeMin ? `${article.readTimeMin} min` : '';

  if (featured) {
    return (
      <Animated.View entering={FadeInDown.duration(420)}>
        <Pressable
          accessibilityRole="button"
          onPress={onPress}
          style={({ pressed }) => [
            styles.featured,
            { opacity: pressed ? 0.96 : 1 },
          ]}>
          <View
            style={[
              styles.featuredCover,
              { backgroundColor: theme.colors.primaryMuted },
            ]}>
            {cover ? (
              <Image source={{ uri: cover }} style={styles.coverImage} />
            ) : null}
            <View style={styles.featuredScrim} />
            <View style={styles.featuredCopy}>
              <View style={styles.featuredMetaRow}>
                {article.isBreaking ? (
                  <View
                    style={[
                      styles.livePill,
                      { backgroundColor: theme.colors.danger },
                    ]}>
                    <View style={styles.liveDot} />
                    <AppText color="inverse" variant="caption" weight="bold">
                      LIVE
                    </AppText>
                  </View>
                ) : (
                  <AppText color="inverse" variant="caption" weight="semibold">
                    {category.toUpperCase()}
                  </AppText>
                )}
                {time ? (
                  <AppText
                    style={styles.featuredMetaMuted}
                    variant="caption"
                    weight="medium">
                    {time}
                  </AppText>
                ) : null}
              </View>
              <AppText
                color="inverse"
                numberOfLines={3}
                style={styles.featuredTitle}
                weight="bold">
                {article.title}
              </AppText>
              {article.dek ? (
                <AppText
                  numberOfLines={2}
                  style={styles.featuredDek}
                  variant="caption">
                  {article.dek}
                </AppText>
              ) : null}
            </View>
          </View>
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={FadeInDown.delay(40 + index * 35).duration(380)}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.row,
          {
            borderBottomColor: theme.colors.border,
            opacity: pressed ? 0.9 : 1,
          },
        ]}>
        <View style={styles.rowCopy}>
          <View style={styles.rowMeta}>
            <AppText color="brand" variant="caption" weight="bold">
              {category.toUpperCase()}
            </AppText>
            {time ? (
              <AppText color="muted" variant="caption">
                · {time}
              </AppText>
            ) : null}
            {read ? (
              <AppText color="muted" variant="caption">
                · {read}
              </AppText>
            ) : null}
          </View>
          <AppText numberOfLines={3} style={styles.rowTitle} weight="semibold">
            {article.title}
          </AppText>
          {article.dek ? (
            <AppText
              color="secondary"
              numberOfLines={2}
              style={styles.rowDek}
              variant="caption">
              {article.dek}
            </AppText>
          ) : null}
        </View>
        <View style={styles.rowSide}>
          {cover ? (
            <Image source={{ uri: cover }} style={styles.thumb} />
          ) : (
            <View
              style={[
                styles.thumb,
                { backgroundColor: theme.colors.primaryMuted },
              ]}
            />
          )}
          {onBookmark ? (
            <Pressable
              accessibilityLabel={article.bookmarked ? 'Remove save' : 'Save'}
              hitSlop={ms(10)}
              onPress={onBookmark}
              style={styles.bookmark}>
              <Bookmark
                color={
                  article.bookmarked
                    ? theme.colors.primary
                    : theme.colors.textMuted
                }
                fill={
                  article.bookmarked ? theme.colors.primary : 'transparent'
                }
                size={ms(18)}
                strokeWidth={2}
              />
            </Pressable>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  featured: {
    marginBottom: vs(8),
    marginHorizontal: -s(16),
  },
  featuredCover: {
    width: '100%',
    height: vs(320),
    overflow: 'hidden',
  },
  coverImage: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  featuredScrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8, 18, 36, 0.28)',
  },
  featuredCopy: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: s(18),
    paddingBottom: vs(20),
    paddingTop: vs(72),
    gap: vs(8),
    backgroundColor: 'rgba(8, 18, 36, 0.62)',
  },
  featuredMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
  },
  featuredMetaMuted: {
    color: 'rgba(255,255,255,0.78)',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    paddingHorizontal: s(8),
    paddingVertical: vs(3),
    borderRadius: ms(4),
  },
  liveDot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
    backgroundColor: '#FFFFFF',
  },
  featuredTitle: {
    fontSize: fontSize(26),
    lineHeight: lineHeight(26, 1.15),
    letterSpacing: -0.4,
  },
  featuredDek: {
    color: 'rgba(255,255,255,0.82)',
    lineHeight: lineHeight(13, 1.4),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: s(14),
    paddingVertical: vs(16),
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: vs(6),
  },
  rowMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: s(2),
  },
  rowTitle: {
    fontSize: fontSize(17),
    lineHeight: lineHeight(17, 1.28),
    letterSpacing: -0.2,
  },
  rowDek: {
    lineHeight: lineHeight(13, 1.4),
  },
  rowSide: {
    alignItems: 'flex-end',
    gap: vs(8),
  },
  thumb: {
    width: ms(92),
    height: ms(92),
    borderRadius: ms(10),
  },
  bookmark: {
    padding: ms(2),
  },
});
