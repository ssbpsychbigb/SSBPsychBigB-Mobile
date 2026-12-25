/**
 * Header overflow menu (web thread parity) and report sheet.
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
import type { LucideIcon } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveFontFamily } from '@/shared/constants/fonts';
import { fontSize, lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, KeyboardSheet } from '@/shared/ui';

export const CHAT_REPORT_REASONS = [
  { value: 'spam', label: 'Spam or misleading' },
  { value: 'abuse', label: 'Abusive or hateful' },
  { value: 'harassment', label: 'Harassment' },
  { value: 'nudity', label: 'Nudity or sexual content' },
  { value: 'violence', label: 'Violence' },
  { value: 'fake_achievement', label: 'Fake achievement' },
  { value: 'copyright', label: 'Copyright' },
  { value: 'other', label: 'Something else' },
] as const;

export type ChatMenuItem = {
  key: string;
  label: string;
  Icon: LucideIcon;
  tone?: 'default' | 'danger';
  separatorBefore?: boolean;
};

export type ChatThreadMenuProps = {
  visible: boolean;
  items: ChatMenuItem[];
  busy?: boolean;
  onClose: () => void;
  onSelect: (key: string) => void;
};

/**
 * Anchored overflow menu with icon + label rows, matching the web thread actions.
 */
export function ChatThreadMenu({
  visible,
  items,
  busy,
  onClose,
  onSelect,
}: ChatThreadMenuProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const cardBg = theme.mode === 'dark' ? theme.colors.surface : theme.colors.background;

  return (
    <Modal
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={visible}>
      <Pressable accessibilityRole="button" onPress={onClose} style={styles.menuRoot}>
        <Pressable
          onPress={(event) => event.stopPropagation()}
          style={[
            styles.menuCard,
            {
              top: insets.top + vs(44),
              backgroundColor: cardBg,
              borderColor: theme.colors.border,
              shadowColor: '#0D1E34',
            },
          ]}>
          <ScrollView bounces={false} style={styles.menuScroll}>
            {items.map((item) => {
              const color =
                item.tone === 'danger' ? theme.colors.danger : theme.colors.text;
              return (
                <View key={item.key}>
                  {item.separatorBefore ? (
                    <View
                      style={[styles.separator, { backgroundColor: theme.colors.border }]}
                    />
                  ) : null}
                  <Pressable
                    disabled={busy}
                    onPress={() => onSelect(item.key)}
                    style={({ pressed }) => [
                      styles.menuItem,
                      pressed ? { backgroundColor: theme.colors.primaryMuted } : null,
                    ]}>
                    <item.Icon color={color} size={ms(20)} strokeWidth={2} />
                    <AppText style={[styles.menuLabel, { color }]} weight="medium">
                      {item.label}
                    </AppText>
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export type ChatReportSheetProps = {
  visible: boolean;
  peerName: string;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (reason: string, note?: string) => void;
};

/**
 * Report reasons matching web, then block the person.
 */
export function ChatReportSheet({
  visible,
  peerName,
  busy,
  onClose,
  onSubmit,
}: ChatReportSheetProps) {
  const theme = useTheme();
  const [reason, setReason] = useState('harassment');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!visible) {
      setReason('harassment');
      setNote('');
    }
  }, [visible]);

  return (
    <KeyboardSheet
      height={0.86}
      onRequestClose={busy ? () => undefined : onClose}
      visible={visible}>
      <View style={styles.reportSheet}>
        <AppText variant="subtitle" weight="bold">
          Report {peerName}?
        </AppText>
        <AppText color="secondary" variant="caption">
          Only the BIGB team sees who reported it. They will also be blocked from messaging you.
        </AppText>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={styles.reasonScroll}>
          {CHAT_REPORT_REASONS.map((item) => {
            const selected = reason === item.value;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                key={item.value}
                onPress={() => setReason(item.value)}
                style={[
                  styles.reasonCard,
                  {
                    borderColor: selected ? theme.colors.primary : theme.colors.border,
                    backgroundColor: selected
                      ? theme.colors.primaryMuted
                      : theme.colors.background,
                  },
                ]}>
                <View
                  style={[
                    styles.radio,
                    { borderColor: selected ? theme.colors.primary : theme.colors.border },
                  ]}>
                  {selected ? (
                    <View
                      style={[styles.radioDot, { backgroundColor: theme.colors.primary }]}
                    />
                  ) : null}
                </View>
                <AppText
                  style={styles.reasonLabel}
                  variant="body"
                  weight={selected ? 'semibold' : 'regular'}>
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
          <TextInput
            accessibilityLabel="Optional report note"
            multiline
            onChangeText={(value) => setNote(value.slice(0, 500))}
            placeholder="Anything else we should know? (optional)"
            placeholderTextColor={theme.colors.textMuted}
            style={[
              styles.note,
              {
                color: theme.colors.text,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface,
                fontFamily: resolveFontFamily('regular'),
              },
            ]}
            textAlignVertical="top"
            value={note}
          />
        </ScrollView>
        <View style={styles.dialogActions}>
          <Pressable
            disabled={busy}
            onPress={onClose}
            style={({ pressed }) => [
              styles.secondaryBtn,
              {
                borderColor: theme.colors.border,
                opacity: pressed ? 0.88 : 1,
              },
            ]}>
            <AppText weight="semibold">Cancel</AppText>
          </Pressable>
          <Pressable
            disabled={busy}
            onPress={() => onSubmit(reason, note.trim() || undefined)}
            style={({ pressed }) => [
              styles.dangerBtn,
              {
                backgroundColor: theme.colors.danger,
                opacity: busy || pressed ? 0.88 : 1,
              },
            ]}>
            <AppText color="inverse" weight="semibold">
              {busy ? 'Sending…' : 'Send report'}
            </AppText>
          </Pressable>
        </View>
      </View>
    </KeyboardSheet>
  );
}

const styles = StyleSheet.create({
  menuRoot: {
    flex: 1,
  },
  menuCard: {
    position: 'absolute',
    right: s(8),
    width: s(268),
    maxHeight: vs(420),
    borderRadius: ms(12),
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: vs(4),
    elevation: 12,
    shadowOpacity: 0.16,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  menuScroll: {
    maxHeight: vs(412),
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
    paddingHorizontal: s(16),
    paddingVertical: vs(12),
  },
  menuLabel: {
    flex: 1,
    fontSize: fontSize(16),
    lineHeight: lineHeight(16, 1.3),
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    marginVertical: vs(4),
    marginHorizontal: s(12),
  },
  reportSheet: {
    flex: 1,
    minHeight: 0,
    gap: vs(8),
  },
  reasonScroll: {
    flex: 1,
    minHeight: 0,
  },
  reasonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    marginBottom: vs(8),
    minHeight: ms(44),
  },
  reasonLabel: {
    flex: 1,
    minWidth: 0,
  },
  radio: {
    width: ms(18),
    height: ms(18),
    borderRadius: ms(9),
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  radioDot: {
    width: ms(8),
    height: ms(8),
    borderRadius: ms(4),
  },
  note: {
    minHeight: vs(84),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    fontSize: fontSize(14),
    marginBottom: vs(8),
  },
  dialogActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: s(8),
    paddingTop: vs(4),
  },
  secondaryBtn: {
    minHeight: ms(44),
    borderRadius: ms(14),
    borderWidth: 1,
    paddingHorizontal: s(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerBtn: {
    minHeight: ms(44),
    borderRadius: ms(14),
    paddingHorizontal: s(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
