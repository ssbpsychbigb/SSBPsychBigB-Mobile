/**
 * ChatGPT-style empty canvas — greeting + 2×2 concrete prompt cards.
 */

import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import {
  Compass,
  MessageSquareText,
  Sparkles,
  Target,
  type LucideIcon,
} from 'lucide-react-native';

import {
  MENTOR_PROMPTS,
  type MentorPrompt,
} from '@/features/ai/lib/mentor-prompts';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

const PROMPT_ICONS: Record<string, LucideIcon> = {
  oir: Target,
  ppdt: MessageSquareText,
  olq: Compass,
  pi: MessageSquareText,
  wat: Sparkles,
  plan: Compass,
};

/** First four prompts — fits a clean 2×2 grid without scrolling. */
const GRID_PROMPTS = MENTOR_PROMPTS.slice(0, 4);

export type MentorEmptyStateProps = {
  firstName?: string;
  examGoal?: string;
  onPickPrompt: (prompt: MentorPrompt) => void;
  disabled?: boolean;
};

/**
 * One composition: brand greeting, one line of support, four task cards.
 */
export function MentorEmptyState({
  firstName,
  examGoal,
  onPickPrompt,
  disabled,
}: MentorEmptyStateProps) {
  const theme = useTheme();
  const hello = firstName ? `Hi ${firstName}` : 'Hi there';

  return (
    <Animated.View entering={FadeIn.duration(320)} style={styles.root}>
      <Animated.View entering={FadeInUp.duration(380)} style={styles.hero}>
        <View
          style={[
            styles.mark,
            { backgroundColor: theme.colors.primaryMuted },
          ]}>
          <Sparkles color={theme.colors.primary} size={ms(22)} strokeWidth={2.2} />
        </View>
        <AppText style={styles.hello} variant="title" weight="bold">
          {hello}
        </AppText>
        <AppText color="secondary" style={styles.support} variant="body">
          {examGoal
            ? `Ask anything about ${examGoal} prep — clear, practical answers.`
            : 'Your defence prep mentor. Ask about OIR, WAT, SRT, PPDT, or interview.'}
        </AppText>
      </Animated.View>

      <View style={styles.grid}>
        {GRID_PROMPTS.map((item, index) => {
          const Icon = PROMPT_ICONS[item.id] || Sparkles;
          return (
            <Animated.View
              entering={FadeInUp.delay(90 + index * 50).duration(340)}
              key={item.id}
              style={styles.gridItem}>
              <Pressable
                accessibilityRole="button"
                disabled={disabled}
                onPress={() => onPickPrompt(item)}
                style={({ pressed }) => [
                  styles.card,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    opacity: disabled ? 0.55 : pressed ? 0.9 : 1,
                  },
                ]}>
                <Icon
                  color={theme.colors.primary}
                  size={ms(18)}
                  strokeWidth={2.1}
                />
                <AppText numberOfLines={2} style={styles.cardLabel} variant="label">
                  {item.label}
                </AppText>
                <AppText
                  color="muted"
                  numberOfLines={2}
                  style={styles.cardHint}
                  variant="caption">
                  {item.prompt}
                </AppText>
              </Pressable>
            </Animated.View>
          );
        })}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: s(20),
    paddingBottom: vs(12),
    gap: vs(28),
  },
  hero: {
    alignItems: 'center',
    gap: vs(10),
  },
  mark: {
    width: ms(52),
    height: ms(52),
    borderRadius: ms(16),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(4),
  },
  hello: {
    textAlign: 'center',
  },
  support: {
    textAlign: 'center',
    lineHeight: ms(22),
    maxWidth: s(300),
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(10),
  },
  gridItem: {
    width: '48%',
    flexGrow: 1,
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    padding: ms(14),
    gap: ms(8),
    minHeight: vs(118),
  },
  cardLabel: {
    marginTop: vs(2),
  },
  cardHint: {
    lineHeight: ms(16),
  },
});
