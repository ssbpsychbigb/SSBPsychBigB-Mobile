/**
 * Feed poll — tap to vote, then show result bars like LinkedIn / web.
 */

import { Pressable, StyleSheet, View } from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';

import { pollHasEnded } from '@/features/feed/lib/feed-post-meta';
import type { FeedPoll } from '@/features/feed/types/feed.types';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type FeedPollBlockProps = {
  poll: FeedPoll;
  votedOptionId?: string | null;
  busy?: boolean;
  onVote?: (optionId: string) => void;
};

export function FeedPollBlock({
  poll,
  votedOptionId,
  busy = false,
  onVote,
}: FeedPollBlockProps) {
  const theme = useTheme();
  const ended = pollHasEnded(poll.endsAt);
  const total =
    poll.totalVotes ?? poll.options.reduce((sum, option) => sum + (option.votes || 0), 0);
  const showResults = Boolean(votedOptionId) || ended;

  return (
    <View style={styles.wrap}>
      {poll.options.map((option) => {
        const mine = votedOptionId === option.id;
        const percent = total > 0 ? Math.round((option.votes / total) * 100) : 0;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: showResults || busy, selected: mine }}
            disabled={showResults || busy || !onVote}
            key={option.id}
            onPress={() => onVote?.(option.id)}
            style={[
              styles.option,
              {
                borderColor: mine ? theme.colors.primary : theme.colors.border,
                backgroundColor: theme.colors.surface,
              },
            ]}>
            {showResults ? (
              <View
                pointerEvents="none"
                style={[
                  styles.fill,
                  {
                    width: `${percent}%`,
                    backgroundColor: mine
                      ? theme.colors.primaryMuted
                      : theme.mode === 'dark'
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(15, 23, 42, 0.06)',
                  },
                ]}
              />
            ) : null}
            <View style={styles.row}>
              <AppText
                color={mine ? 'brand' : undefined}
                style={styles.label}
                variant="label"
                weight={mine ? 'semibold' : 'medium'}>
                {option.text}
              </AppText>
              {showResults ? (
                <AppText color="secondary" variant="caption" weight="semibold">
                  {percent}%
                </AppText>
              ) : null}
              {mine ? (
                <CheckCircle2 color={theme.colors.primary} size={ms(16)} strokeWidth={2.2} />
              ) : null}
            </View>
            {mine ? (
              <AppText color="brand" style={styles.yourVote} variant="caption" weight="semibold">
                Your vote
              </AppText>
            ) : null}
          </Pressable>
        );
      })}
      <AppText color="muted" variant="caption">
        {total} vote{total === 1 ? '' : 's'}
        {ended
          ? ' · Final results'
          : poll.endsAt
            ? ` · Ends ${new Date(poll.endsAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
              })}`
            : ''}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: s(14),
    paddingBottom: vs(10),
    gap: vs(8),
  },
  option: {
    minHeight: ms(44),
    borderWidth: 1,
    borderRadius: ms(12),
    overflow: 'hidden',
    justifyContent: 'center',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  yourVote: {
    paddingHorizontal: s(12),
    paddingBottom: vs(8),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
  },
  label: {
    flex: 1,
    minWidth: 0,
  },
});
