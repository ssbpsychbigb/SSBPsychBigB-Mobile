/**
 * Grouped subject chips — wrapping multi or single select for phone widths.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import {
  DEFENCE_CATEGORY_OPTIONS,
  GENERAL_CATEGORY_OPTIONS,
  type ExamGoalValue,
} from '@/features/auth/constants/exam-goals';
import { fontSize, lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type SubjectPickerProps = {
  selected: readonly string[];
  multi?: boolean;
  helper?: string;
  onToggle: (value: ExamGoalValue) => void;
};

/**
 * Subjects and defence exams as two labelled groups.
 * Selected chips fill so the state is clear without relying on colour alone.
 */
export function SubjectPicker({
  selected,
  multi = false,
  helper,
  onToggle,
}: SubjectPickerProps) {
  return (
    <View style={styles.root}>
      {helper ? (
        <AppText color="muted" style={styles.helper} variant="caption">
          {helper}
        </AppText>
      ) : (
        <AppText color="muted" style={styles.helper} variant="caption">
          {multi ? 'Choose as many as you like' : 'Choose one'}
        </AppText>
      )}
      <Group
        options={GENERAL_CATEGORY_OPTIONS}
        selected={selected}
        title="Subjects"
        onToggle={onToggle}
      />
      <Group
        options={DEFENCE_CATEGORY_OPTIONS}
        selected={selected}
        title="Defence exams"
        onToggle={onToggle}
      />
    </View>
  );
}

function Group({
  title,
  options,
  selected,
  onToggle,
}: {
  title: string;
  options: ReadonlyArray<{ value: ExamGoalValue; label: string }>;
  selected: readonly string[];
  onToggle: (value: ExamGoalValue) => void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.group}>
      <AppText color="secondary" style={styles.groupTitle} variant="caption" weight="semibold">
        {title}
      </AppText>
      <View style={styles.wrap}>
        {options.map((option) => {
          const on = selected.includes(option.value);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              key={option.value}
              onPress={() => onToggle(option.value)}
              style={[
                styles.chip,
                {
                  backgroundColor: on ? theme.colors.primary : theme.colors.surface,
                  borderColor: on ? theme.colors.primary : theme.colors.border,
                },
              ]}>
              <AppText
                color={on ? 'inverse' : 'secondary'}
                style={styles.chipText}
                variant="caption"
                weight="semibold">
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: vs(12),
  },
  helper: {
    fontSize: fontSize(12),
    lineHeight: lineHeight(12, 16 / 12),
  },
  group: {
    gap: vs(8),
  },
  groupTitle: {
    letterSpacing: 0.2,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
  },
  chip: {
    minHeight: ms(44),
    paddingHorizontal: s(14),
    paddingVertical: vs(10),
    borderRadius: ms(22),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  chipText: {
    fontSize: fontSize(13),
    lineHeight: lineHeight(13, 18 / 13),
    textAlign: 'center',
  },
});
