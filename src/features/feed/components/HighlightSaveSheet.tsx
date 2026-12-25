/**
 * Choose a new highlight or add the current story to an existing group.
 */

import { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';

import type { DayBriefHighlight } from '@/features/feed/types/feed.types';
import { fontSize, ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type HighlightSaveSheetProps = {
  visible: boolean;
  busy?: boolean;
  highlights: DayBriefHighlight[];
  onClose: () => void;
  onCreate: (title: string) => void;
  onAdd: (highlightId: string) => void;
};

export function HighlightSaveSheet({
  visible,
  busy = false,
  highlights,
  onClose,
  onCreate,
  onAdd,
}: HighlightSaveSheetProps) {
  const theme = useTheme();
  const [title, setTitle] = useState('');

  useEffect(() => {
    if (!visible) {
      setTitle('');
    }
  }, [visible]);

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      transparent
      visible={visible}>
      <Pressable onPress={onClose} style={styles.backdrop} />
      <View style={[styles.card, { backgroundColor: theme.colors.background }]}>
        <AppText variant="label" weight="bold">
          Save to highlight
        </AppText>
        <AppText color="muted" variant="caption">
          Create a new group, or add this story to one you already have.
        </AppText>
        <TextInput
          editable={!busy}
          onChangeText={setTitle}
          placeholder="New highlight name"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surface,
            },
          ]}
          value={title}
        />
        <Pressable
          disabled={busy}
          onPress={() => onCreate(title.trim() || 'Highlight')}
          style={[styles.primary, { backgroundColor: theme.colors.primary }]}>
          <AppText color="inverse" weight="semibold">
            Create new highlight
          </AppText>
        </Pressable>
        {highlights.length ? (
          <ScrollView style={styles.list}>
            {highlights.map((highlight) => (
              <Pressable
                disabled={busy}
                key={highlight.id}
                onPress={() => onAdd(highlight.id)}
                style={[
                  styles.row,
                  {
                    borderColor: theme.colors.border,
                    backgroundColor: theme.colors.surface,
                  },
                ]}>
                <AppText numberOfLines={1} weight="semibold">
                  {highlight.title}
                </AppText>
                <AppText color="muted" variant="caption">
                  {highlight.itemCount}{' '}
                  {highlight.itemCount === 1 ? 'story' : 'stories'}
                </AppText>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <AppText color="muted" variant="caption">
            No highlights yet. Create the first one above.
          </AppText>
        )}
        <Pressable onPress={onClose} style={styles.cancel}>
          <AppText color="brand" weight="semibold">
            Cancel
          </AppText>
        </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  card: {
    marginTop: '28%',
    marginHorizontal: s(20),
    borderRadius: ms(16),
    padding: s(16),
    gap: vs(10),
    maxHeight: '64%',
  },
  input: {
    borderWidth: 1,
    borderRadius: ms(12),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    fontSize: fontSize(15),
  },
  primary: {
    borderRadius: ms(12),
    alignItems: 'center',
    paddingVertical: vs(12),
  },
  list: {
    maxHeight: vs(220),
  },
  row: {
    borderWidth: 1,
    borderRadius: ms(12),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    marginBottom: vs(8),
    gap: vs(2),
  },
  cancel: {
    alignItems: 'center',
    paddingVertical: vs(6),
  },
});
