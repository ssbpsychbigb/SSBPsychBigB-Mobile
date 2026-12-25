/**
 * Chat card for a shared 24-hour story. Tap opens the original if it is still visible.
 */

import { Image, StyleSheet, View } from 'react-native';

import type { MessageBrief } from '@/features/message/types/chat.types';
import { ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type SharedStoryCardProps = {
  brief: MessageBrief;
  mine?: boolean;
};

export function SharedStoryCard({ brief, mine }: SharedStoryCardProps) {
  const theme = useTheme();
  const poster = resolveUploadUrl(brief.posterUrl);

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: mine ? 'rgba(255,255,255,0.14)' : theme.colors.surface,
          borderColor: mine ? 'rgba(255,255,255,0.22)' : theme.colors.border,
        },
      ]}>
      {poster ? (
        <Image
          accessibilityLabel="Shared story preview"
          source={{ uri: poster }}
          style={styles.poster}
        />
      ) : (
        <View style={[styles.poster, styles.fallback]}>
          <AppText color="inverse" variant="caption" weight="bold">
            24h
          </AppText>
        </View>
      )}
      <View style={styles.copy}>
        <AppText
          color={mine ? 'inverse' : 'muted'}
          variant="caption"
          weight="semibold">
          Story
        </AppText>
        <AppText
          color={mine ? 'inverse' : 'primary'}
          numberOfLines={2}
          variant="caption"
          weight="semibold">
          {brief.caption || brief.authorName || 'Shared a story'}
        </AppText>
        <AppText
          color={mine ? 'inverse' : 'brand'}
          variant="caption"
          weight="semibold">
          View story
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
    padding: s(8),
  },
  poster: {
    width: s(44),
    height: vs(72),
    borderRadius: ms(8),
    backgroundColor: '#0D1E34',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: vs(3),
  },
});
