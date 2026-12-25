/**
 * Bottom sheet for Learn sort + filters — grouped categories, defence-only facets.
 */

import { useEffect, useState, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  DEFAULT_LEARN_FILTERS,
  LEARN_CATEGORY_OPTIONS,
  LEARN_DEFENCE_OPTIONS,
  LEARN_ENTRY_OPTIONS,
  LEARN_LEVEL_OPTIONS,
  LEARN_PRICE_OPTIONS,
  LEARN_SERVICE_OPTIONS,
  LEARN_SORT_OPTIONS,
  LEARN_SUBJECT_OPTIONS,
  isDefenceLearnFilter,
  normalizeLearnFilters,
  type LearnFilterDraft,
} from '@/features/learn/lib/learn-filters';
import { fontSize, lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Button } from '@/shared/ui';

export type LearnFilterSheetProps = {
  visible: boolean;
  value: LearnFilterDraft;
  onClose: () => void;
  onApply: (next: LearnFilterDraft) => void;
};

/**
 * Phone filter sheet: grouped chips, batch apply, safe-area footer.
 */
export function LearnFilterSheet({
  visible,
  value,
  onClose,
  onApply,
}: LearnFilterSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { height, width } = useWindowDimensions();
  const [draft, setDraft] = useState(value);
  const defenceOpen = isDefenceLearnFilter(draft.examGoal);
  const categoryValue = defenceOpen ? '' : draft.examGoal;
  const defenceValue = defenceOpen ? draft.examGoal : '';

  useEffect(() => {
    if (visible) {
      setDraft(value);
    }
  }, [visible, value]);

  const pickCategory = (id: string) => {
    setDraft((prev) =>
      normalizeLearnFilters({
        ...prev,
        examGoal: id,
      }),
    );
  };

  const pickDefence = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      examGoal: id,
      ...(id
        ? null
        : { entryLevel: '', service: '', subject: '' }),
    }));
  };

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      transparent
      visible={visible}>
      <Pressable onPress={onClose} style={styles.backdrop}>
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.background,
              height: height * 0.88,
              paddingBottom: Math.max(insets.bottom, vs(16)),
              width,
            },
          ]}>
          <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
          <AppText variant="subtitle" weight="bold">
            Sort & filters
          </AppText>
          <AppText color="muted" style={styles.lead} variant="caption">
            Pick a subject or a defence exam. Entry, service, and subject appear
            after a defence exam.
          </AppText>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}>
            <Section title="Sort by">
              {LEARN_SORT_OPTIONS.map((item) => (
                <Choice
                  key={item.id}
                  label={item.label}
                  on={draft.sort === item.id}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, sort: item.id }))
                  }
                />
              ))}
            </Section>

            <Section title="Price">
              {LEARN_PRICE_OPTIONS.map((item) => (
                <Choice
                  key={String(item.id)}
                  label={item.label}
                  on={draft.price === item.id}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, price: item.id }))
                  }
                />
              ))}
            </Section>

            <Section helper="Choose one" title="Categories">
              {LEARN_CATEGORY_OPTIONS.map((item) => (
                <Choice
                  key={item.id || 'all-categories'}
                  label={item.label}
                  on={categoryValue === item.id}
                  onPress={() => pickCategory(item.id)}
                />
              ))}
            </Section>

            <Section helper="Choose one" title="Defence exams">
              {LEARN_DEFENCE_OPTIONS.map((item) => (
                <Choice
                  key={item.id || 'any-defence'}
                  label={item.label}
                  on={defenceValue === item.id}
                  onPress={() => pickDefence(item.id)}
                />
              ))}
            </Section>

            <Section title="Level">
              {LEARN_LEVEL_OPTIONS.map((item) => (
                <Choice
                  key={String(item.id)}
                  label={item.label}
                  on={draft.difficulty === item.id}
                  onPress={() =>
                    setDraft((prev) => ({ ...prev, difficulty: item.id }))
                  }
                />
              ))}
            </Section>

            {defenceOpen ? (
              <>
                <Section title="Entry">
                  {LEARN_ENTRY_OPTIONS.map((item) => (
                    <Choice
                      key={item.id || 'any-entry'}
                      label={item.label}
                      on={draft.entryLevel === item.id}
                      onPress={() =>
                        setDraft((prev) => ({ ...prev, entryLevel: item.id }))
                      }
                    />
                  ))}
                </Section>
                <Section title="Service">
                  {LEARN_SERVICE_OPTIONS.map((item) => (
                    <Choice
                      key={item.id || 'any-service'}
                      label={item.label}
                      on={draft.service === item.id}
                      onPress={() =>
                        setDraft((prev) => ({ ...prev, service: item.id }))
                      }
                    />
                  ))}
                </Section>
                <Section title="Subject">
                  {LEARN_SUBJECT_OPTIONS.map((item) => (
                    <Choice
                      key={item.id || 'any-subject'}
                      label={item.label}
                      on={draft.subject === item.id}
                      onPress={() =>
                        setDraft((prev) => ({ ...prev, subject: item.id }))
                      }
                    />
                  ))}
                </Section>
              </>
            ) : null}
          </ScrollView>

          <View style={styles.actions}>
            <Button
              onPress={() => {
                setDraft(DEFAULT_LEARN_FILTERS);
                onApply(DEFAULT_LEARN_FILTERS);
              }}
              style={styles.flex}
              variant="secondary">
              Reset
            </Button>
            <Button
              onPress={() => onApply(normalizeLearnFilters(draft))}
              style={styles.flex}>
              Apply
            </Button>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Section({
  title,
  helper,
  children,
}: {
  title: string;
  helper?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.section}>
      <AppText color="muted" variant="caption" weight="semibold">
        {title.toUpperCase()}
      </AppText>
      {helper ? (
        <AppText color="muted" variant="caption">
          {helper}
        </AppText>
      ) : null}
      <View style={styles.wrap}>{children}</View>
    </View>
  );
}

function Choice({
  label,
  on,
  onPress,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[
        styles.choice,
        {
          backgroundColor: on ? theme.colors.primary : theme.colors.surface,
          borderColor: on ? theme.colors.primary : theme.colors.border,
        },
      ]}>
      <AppText
        color={on ? 'inverse' : 'secondary'}
        style={styles.choiceText}
        variant="caption"
        weight="semibold">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(13, 30, 52, 0.45)',
  },
  sheet: {
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
    paddingHorizontal: s(20),
    paddingTop: vs(8),
    width: '100%',
    overflow: 'hidden',
  },
  lead: {
    marginTop: vs(6),
    fontSize: fontSize(12),
    lineHeight: lineHeight(12, 17 / 12),
  },
  scroll: {
    marginTop: vs(8),
    flex: 1,
  },
  scrollContent: {
    paddingBottom: vs(12),
  },
  handle: {
    alignSelf: 'center',
    width: s(36),
    height: vs(4),
    borderRadius: ms(99),
    marginBottom: vs(6),
  },
  section: {
    gap: vs(8),
    marginTop: vs(10),
    marginBottom: vs(4),
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
  },
  choice: {
    minHeight: ms(44),
    paddingHorizontal: s(14),
    paddingVertical: vs(10),
    borderRadius: ms(22),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  choiceText: {
    fontSize: fontSize(13),
    lineHeight: lineHeight(13, 18 / 13),
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: s(10),
    marginTop: vs(12),
  },
  flex: {
    flex: 1,
  },
});
