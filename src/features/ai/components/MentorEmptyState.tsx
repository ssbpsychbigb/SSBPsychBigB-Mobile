/**
 * Mentor empty canvas — greeting from saved subjects + server suggestions.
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

import { MentorSuggestionChips } from '@/features/ai/components/MentorSuggestionChips';
import {
  MENTOR_PROMPTS,
  type MentorPrompt,
} from '@/features/ai/lib/mentor-prompts';
import type { MentorSuggestion } from '@/features/ai/types/ai.types';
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

const GRID_PROMPTS = MENTOR_PROMPTS.slice(0, 4);

export type MentorEmptyStateProps = {
  firstName?: string;
  welcome: string;
  suggestions: MentorSuggestion[];
  useLocalPrompts: boolean;
  onPickQuestion: (question: string) => void;
  onPickPrompt: (prompt: MentorPrompt) => void;
  disabled?: boolean;
};

export function MentorEmptyState({
  firstName,
  welcome,
  suggestions,
  useLocalPrompts,
  onPickQuestion,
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
          {welcome}
        </AppText>
      </Animated.View>

      {useLocalPrompts ? (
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
                    numberOfLines={3}
                    style={styles.cardHint}
                    variant="caption">
                    {item.prompt}
                  </AppText>
                </Pressable>
              </Animated.View>
            );
          })}
        </View>
      ) : (
        <View style={styles.serverBlock}>
          <AppText color="muted" variant="caption" weight="semibold">
            TRY A QUESTION
          </AppText>
          <MentorSuggestionChips
            disabled={disabled}
            items={suggestions.slice(0, 4)}
            onPick={onPickQuestion}
          />
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: s(20),
    paddingTop: vs(8),
    paddingBottom: vs(8),
    gap: vs(14),
  },
  hero: {
    alignItems: 'center',
    gap: vs(8),
  },
  mark: {
    width: ms(44),
    height: ms(44),
    borderRadius: ms(14),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: vs(2),
  },
  hello: {
    textAlign: 'center',
  },
  support: {
    textAlign: 'center',
    lineHeight: ms(22),
    maxWidth: s(320),
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(10),
  },
  gridItem: {
    width: '48%',
    flexGrow: 1,
    minWidth: s(140),
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    padding: ms(14),
    gap: ms(8),
    minHeight: vs(120),
  },
  cardLabel: {
    marginTop: vs(2),
  },
  cardHint: {
    lineHeight: ms(16),
  },
  serverBlock: {
    gap: vs(8),
  },
});
