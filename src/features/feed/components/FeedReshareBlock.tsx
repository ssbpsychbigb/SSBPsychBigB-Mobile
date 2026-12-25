/**
 * Nested original post on a reshare card.
 */

import { Image, StyleSheet, View } from 'react-native';
import { Repeat2 } from 'lucide-react-native';

import type { FeedPreviewPost } from '@/features/feed/data/feed-preview';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export function FeedReshareBanner({ name }: { name: string }) {
  const theme = useTheme();
  return (
    <View style={styles.banner}>
      <Repeat2 color={theme.colors.textMuted} size={ms(13)} strokeWidth={2.2} />
      <AppText color="muted" numberOfLines={1} style={styles.bannerText} variant="caption" weight="semibold">
        Reshared from {name}
      </AppText>
    </View>
  );
}

export function FeedReshareBlock({
  reshare,
}: {
  reshare: NonNullable<FeedPreviewPost['reshareFrom']>;
}) {
  const theme = useTheme();
  const image = reshare.imageUris?.[0];

  return (
    <View
      style={[
        styles.card,
        { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
      ]}>
      {reshare.unavailable ? (
        <AppText color="muted" variant="body">
          Original post is no longer available.
        </AppText>
      ) : (
        <>
          <AppText color="muted" variant="caption" weight="semibold">
            Originally posted by {reshare.authorName || 'a member'}
          </AppText>
          {reshare.body ? (
            <AppText style={styles.body} variant="body">
              {reshare.body}
            </AppText>
          ) : null}
          {image ? (
            <Image resizeMode="cover" source={{ uri: image }} style={styles.image} />
          ) : reshare.videoUri ? (
            <View style={[styles.image, { backgroundColor: '#0F172A' }]} />
          ) : null}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    paddingHorizontal: s(14),
    paddingTop: vs(8),
  },
  bannerText: {
    flex: 1,
    minWidth: 0,
  },
  card: {
    marginHorizontal: s(14),
    marginBottom: vs(10),
    borderWidth: 1,
    borderRadius: ms(14),
    padding: s(12),
    gap: vs(6),
  },
  body: {
    marginTop: vs(2),
  },
  image: {
    width: '100%',
    height: vs(160),
    borderRadius: ms(12),
    marginTop: vs(4),
  },
});
