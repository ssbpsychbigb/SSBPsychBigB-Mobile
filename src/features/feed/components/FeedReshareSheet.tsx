/**
 * Optional caption before resharing a post onto the viewer's feed.
 */

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { resolveFontFamily } from '@/shared/constants/fonts';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, KeyboardSheet } from '@/shared/ui';

export type FeedReshareSheetProps = {
  visible: boolean;
  authorName: string;
  busy: boolean;
  onClose: () => void;
  onSubmit: (caption: string) => void;
};

export function FeedReshareSheet({
  visible,
  authorName,
  busy,
  onClose,
  onSubmit,
}: FeedReshareSheetProps) {
  const theme = useTheme();
  const [caption, setCaption] = useState('');

  useEffect(() => {
    if (!visible) {
      setCaption('');
    }
  }, [visible]);

  return (
    <KeyboardSheet onRequestClose={onClose} visible={visible}>
      <View style={styles.body}>
        <AppText variant="subtitle" weight="bold">
          Reshare this post
        </AppText>
        <AppText color="secondary" variant="caption">
          It will appear on your feed as reshared from {authorName}.
        </AppText>
        <TextInput
          editable={!busy}
          maxLength={500}
          multiline
          onChangeText={setCaption}
          placeholder="Add a thought (optional)"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surface,
              fontFamily: resolveFontFamily('regular'),
            },
          ]}
          value={caption}
        />
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={onClose}
            style={[styles.btn, { borderColor: theme.colors.border }]}>
            <AppText variant="label" weight="semibold">
              Cancel
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => onSubmit(caption.trim())}
            style={[styles.btn, styles.primary, { backgroundColor: theme.colors.primary }]}>
            <AppText color="inverse" variant="label" weight="semibold">
              {busy ? 'Resharing…' : 'Reshare'}
            </AppText>
          </Pressable>
        </View>
      </View>
    </KeyboardSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: s(16),
    paddingBottom: vs(16),
    gap: vs(10),
  },
  input: {
    minHeight: vs(88),
    borderWidth: 1,
    borderRadius: ms(14),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    textAlignVertical: 'top',
  },
  actions: {
    flexDirection: 'row',
    gap: s(8),
  },
  btn: {
    flex: 1,
    minHeight: ms(44),
    borderRadius: ms(12),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    borderWidth: 0,
  },
});
