/**
 * One-tap Mentor questions — wrap so long prompts stay readable.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import type { MentorSuggestion } from '@/features/ai/types/ai.types';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type MentorSuggestionChipsProps = {
  items: MentorSuggestion[];
  onPick: (question: string) => void;
  disabled?: boolean;
};

export function MentorSuggestionChips({
  items,
  onPick,
  disabled,
}: MentorSuggestionChipsProps) {
  const theme = useTheme();
  if (!items.length) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      {items.map((item) => (
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          key={item.id}
          onPress={() => onPick(item.question)}
          style={({ pressed }) => [
            styles.chip,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              opacity: disabled ? 0.55 : pressed ? 0.88 : 1,
            },
          ]}>
          {item.exam ? (
            <AppText color="brand" variant="caption" weight="bold">
              {item.exam}
            </AppText>
          ) : null}
          <AppText style={styles.question} variant="caption">
            {item.question}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
  },
  chip: {
    maxWidth: '100%',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(8),
    minHeight: ms(40),
    gap: vs(1),
  },
  question: {
    flexShrink: 1,
  },
});
