/**
 * Chat lines — user soft pill on the right; mentor full-bleed text (no heavy bubble).
 */

import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import type { MentorMessage } from '@/features/ai/types/ai.types';
import { ms, s } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type MentorBubbleProps = {
  message: MentorMessage;
  index: number;
};

/**
 * Matches modern AI chat apps: assistant reads as document text, user as a chip.
 */
export function MentorBubble({ message, index }: MentorBubbleProps) {
  const theme = useTheme();
  const mine = message.role === 'user';

  if (mine) {
    return (
      <Animated.View
        entering={FadeInDown.delay(Math.min(index, 5) * 30).duration(240)}
        style={styles.userRow}>
        <View
          style={[
            styles.userBubble,
            { backgroundColor: theme.colors.primary },
          ]}>
          <AppText color="inverse" style={styles.body} variant="body">
            {message.text}
          </AppText>
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 5) * 30).duration(240)}
      style={styles.mentorRow}>
      <AppText color="muted" style={styles.mentorLabel} variant="caption" weight="semibold">
        Mentor
      </AppText>
      <AppText style={styles.body} variant="body">
        {message.text}
      </AppText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  userRow: {
    alignItems: 'flex-end',
    paddingHorizontal: s(16),
    marginBottom: ms(14),
  },
  userBubble: {
    maxWidth: '82%',
    paddingHorizontal: ms(14),
    paddingVertical: ms(10),
    borderRadius: ms(18),
    borderBottomRightRadius: ms(6),
  },
  mentorRow: {
    paddingHorizontal: s(16),
    marginBottom: ms(18),
    gap: ms(6),
  },
  mentorLabel: {
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  body: {
    lineHeight: ms(23),
  },
});
