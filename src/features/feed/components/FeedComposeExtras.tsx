/**
 * Extra composer fields for poll, question, and achievement posts.
 */

import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Plus, X } from 'lucide-react-native';

import {
  ACHIEVEMENT_KIND_LABELS,
  ACHIEVEMENT_KINDS,
  POLL_DURATION_LABELS,
  POLL_DURATIONS,
} from '@/features/feed/lib/feed-post-meta';
import type { AchievementKind, PollDuration } from '@/features/feed/types/feed.types';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppDateField, AppText } from '@/shared/ui';

export type ComposePostKind = 'text' | 'poll' | 'question' | 'achievement';

export function ComposeKindChips({
  value,
  locked,
  onChange,
}: {
  value: ComposePostKind;
  locked?: boolean;
  onChange: (kind: ComposePostKind) => void;
}) {
  const theme = useTheme();
  const kinds: Array<{ key: ComposePostKind; label: string }> = [
    { key: 'text', label: 'Post' },
    { key: 'poll', label: 'Poll' },
    { key: 'question', label: 'Question' },
    { key: 'achievement', label: 'Achievement' },
  ];

  return (
    <View style={styles.chips}>
      {kinds.map((kind) => {
        const active = value === kind.key;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: active, disabled: locked }}
            disabled={locked && !active}
            key={kind.key}
            onPress={() => onChange(kind.key)}
            style={[
              styles.chip,
              {
                borderColor: active ? theme.colors.primary : theme.colors.border,
                backgroundColor: active ? theme.colors.primaryMuted : theme.colors.surface,
                opacity: locked && !active ? 0.45 : 1,
              },
            ]}>
            <AppText color={active ? 'brand' : 'secondary'} variant="caption" weight="semibold">
              {kind.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PollComposerFields({
  options,
  duration,
  disabled,
  onChangeOption,
  onAdd,
  onRemove,
  onDuration,
}: {
  options: string[];
  duration: PollDuration;
  disabled?: boolean;
  onChangeOption: (index: number, value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onDuration: (value: PollDuration) => void;
}) {
  const theme = useTheme();

  return (
    <View style={styles.block}>
      <AppText variant="label" weight="semibold">
        Poll options
      </AppText>
      {options.map((option, index) => (
        <View key={`opt-${index}`} style={styles.optionRow}>
          <TextInput
            editable={!disabled}
            maxLength={80}
            onChangeText={(value) => onChangeOption(index, value)}
            placeholder={`Option ${index + 1}`}
            placeholderTextColor={theme.colors.textMuted}
            style={[
              styles.field,
              {
                color: theme.colors.text,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface,
                fontFamily: resolveFontFamily('regular'),
              },
            ]}
            value={option}
          />
          {options.length > 2 ? (
            <Pressable
              accessibilityLabel={`Remove option ${index + 1}`}
              accessibilityRole="button"
              disabled={disabled}
              hitSlop={8}
              onPress={() => onRemove(index)}
              style={styles.iconBtn}>
              <X color={theme.colors.textMuted} size={ms(16)} strokeWidth={2.2} />
            </Pressable>
          ) : null}
        </View>
      ))}
      {options.length < 6 ? (
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={onAdd}
          style={styles.addRow}>
          <Plus color={theme.colors.primary} size={ms(16)} strokeWidth={2.2} />
          <AppText color="brand" variant="caption" weight="semibold">
            Add option
          </AppText>
        </Pressable>
      ) : null}
      <AppText color="secondary" variant="caption" weight="semibold">
        Poll length
      </AppText>
      <View style={styles.chips}>
        {POLL_DURATIONS.map((item) => {
          const active = duration === item;
          return (
            <Pressable
              accessibilityRole="button"
              disabled={disabled}
              key={item}
              onPress={() => onDuration(item)}
              style={[
                styles.chip,
                {
                  borderColor: active ? theme.colors.primary : theme.colors.border,
                  backgroundColor: active ? theme.colors.primaryMuted : theme.colors.surface,
                },
              ]}>
              <AppText color={active ? 'brand' : 'secondary'} variant="caption" weight="semibold">
                {POLL_DURATION_LABELS[item]}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function QuestionComposerFields({
  askMentor,
  disabled,
  onToggle,
}: {
  askMentor: boolean;
  disabled?: boolean;
  onToggle: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: askMentor }}
      disabled={disabled}
      onPress={onToggle}
      style={[
        styles.toggle,
        {
          borderColor: askMentor ? theme.colors.primary : theme.colors.border,
          backgroundColor: askMentor ? theme.colors.primaryMuted : theme.colors.surface,
        },
      ]}>
      <View style={styles.toggleCopy}>
        <AppText variant="label" weight="semibold">
          Ask Mentor
        </AppText>
        <AppText color="secondary" variant="caption">
          Mentors see this first and can answer with their experience.
        </AppText>
      </View>
      <View
        style={[
          styles.switchTrack,
          { backgroundColor: askMentor ? theme.colors.primary : theme.colors.border },
        ]}>
        <View
          style={[
            styles.switchThumb,
            { alignSelf: askMentor ? 'flex-end' : 'flex-start' },
          ]}
        />
      </View>
    </Pressable>
  );
}

export function AchievementComposerFields({
  kind,
  board,
  date,
  disabled,
  onKind,
  onBoard,
  onDate,
}: {
  kind: AchievementKind;
  board: string;
  date: string;
  disabled?: boolean;
  onKind: (kind: AchievementKind) => void;
  onBoard: (value: string) => void;
  onDate: (value: string) => void;
}) {
  const theme = useTheme();
  return (
    <View style={styles.block}>
      <AppText variant="label" weight="semibold">
        What happened
      </AppText>
      <View style={styles.chips}>
        {ACHIEVEMENT_KINDS.map((item) => {
          const active = kind === item;
          return (
            <Pressable
              accessibilityRole="button"
              disabled={disabled}
              key={item}
              onPress={() => onKind(item)}
              style={[
                styles.chip,
                {
                  borderColor: active ? theme.colors.primary : theme.colors.border,
                  backgroundColor: active ? theme.colors.primaryMuted : theme.colors.surface,
                },
              ]}>
              <AppText color={active ? 'brand' : 'secondary'} variant="caption" weight="semibold">
                {ACHIEVEMENT_KIND_LABELS[item]}
              </AppText>
            </Pressable>
          );
        })}
      </View>
      <TextInput
        editable={!disabled}
        maxLength={120}
        onChangeText={onBoard}
        placeholder="Board name, e.g. 18 SSB Allahabad"
        placeholderTextColor={theme.colors.textMuted}
        style={[
          styles.field,
          {
            color: theme.colors.text,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surface,
            fontFamily: resolveFontFamily('regular'),
          },
        ]}
        value={board}
      />
      <AppDateField disabled={disabled} label="Date" onChange={onDate} value={date} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: vs(8),
    marginTop: vs(4),
    marginBottom: vs(8),
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    marginTop: vs(10),
  },
  chip: {
    minHeight: ms(36),
    paddingHorizontal: s(12),
    paddingVertical: vs(6),
    borderRadius: ms(16),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
  },
  field: {
    flex: 1,
    minHeight: ms(44),
    borderWidth: 1,
    borderRadius: ms(12),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
  },
  iconBtn: {
    width: ms(36),
    height: ms(36),
    alignItems: 'center',
    justifyContent: 'center',
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    minHeight: ms(36),
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
    borderWidth: 1,
    borderRadius: ms(14),
    padding: s(12),
    marginTop: vs(8),
    marginBottom: vs(8),
  },
  toggleCopy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
  switchTrack: {
    width: ms(42),
    height: ms(24),
    borderRadius: ms(12),
    padding: ms(2),
    justifyContent: 'center',
  },
  switchThumb: {
    width: ms(20),
    height: ms(20),
    borderRadius: ms(10),
    backgroundColor: '#FFFFFF',
  },
});
