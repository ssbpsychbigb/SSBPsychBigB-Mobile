/**
 * Account notification categories. Alerts is labeled Applications and alerts.
 */

import { Modal, Pressable, ScrollView, StyleSheet, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  PREF_LABELS,
  PREF_ORDER,
} from '@/features/notifications/lib/notification-display';
import type {
  NotificationCategory,
  NotificationPreferences,
} from '@/features/notifications/types/notification.types';
import { fontSize, lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Spinner } from '@/shared/ui';

type NotificationPrefsSheetProps = {
  visible: boolean;
  prefs?: NotificationPreferences;
  loading?: boolean;
  saving?: boolean;
  onClose: () => void;
  onToggle: (key: NotificationCategory, value: boolean) => void;
};

export function NotificationPrefsSheet({
  visible,
  prefs,
  loading = false,
  saving = false,
  onClose,
  onToggle,
}: NotificationPrefsSheetProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={visible}>
      <Pressable onPress={onClose} style={styles.backdrop} />
      <View
        style={[
          styles.sheet,
          {
            backgroundColor: theme.colors.background,
            paddingBottom: insets.bottom + vs(16),
            maxHeight: '82%',
          },
        ]}>
        <View style={[styles.grabber, { backgroundColor: theme.colors.border }]} />
        <AppText style={[styles.title, { color: theme.colors.text }]} weight="bold">
          Manage notifications
        </AppText>
        <AppText color="secondary" style={styles.lead}>
          These choices sync to your account. Applications and alerts covers join requests, course review, instructor assignment, and enrollments.
        </AppText>

        {loading || !prefs ? (
          <Spinner label="Loading preferences" />
        ) : (
          <ScrollView
            contentContainerStyle={styles.list}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {PREF_ORDER.map((key) => {
              const on = prefs.categories[key] !== false;
              return (
                <View
                  key={key}
                  style={[styles.row, { borderColor: theme.colors.border }]}>
                  <View style={styles.copy}>
                    <AppText
                      numberOfLines={3}
                      style={[styles.label, { color: theme.colors.text }]}
                      weight="semibold">
                      {PREF_LABELS[key]}
                    </AppText>
                    {key === 'alerts' ? (
                      <AppText color="muted" numberOfLines={3} style={styles.hint}>
                        Join requests, course approval, instructor assignment, enrollments
                      </AppText>
                    ) : null}
                  </View>
                  <Switch
                    accessibilityLabel={PREF_LABELS[key]}
                    disabled={saving}
                    onValueChange={(value) => onToggle(key, value)}
                    thumbColor="#FFFFFF"
                    trackColor={{
                      false: theme.colors.border,
                      true: theme.colors.primary,
                    }}
                    value={on}
                  />
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 16, 32, 0.42)',
  },
  sheet: {
    borderTopLeftRadius: ms(22),
    borderTopRightRadius: ms(22),
    paddingHorizontal: s(18),
    paddingTop: vs(10),
  },
  grabber: {
    alignSelf: 'center',
    width: ms(42),
    height: ms(4),
    borderRadius: ms(2),
    marginBottom: vs(12),
  },
  title: {
    fontSize: fontSize(18),
    lineHeight: lineHeight(18, 1.3),
  },
  lead: {
    marginTop: vs(6),
    marginBottom: vs(12),
    fontSize: fontSize(13),
    lineHeight: lineHeight(13, 1.45),
  },
  list: {
    paddingBottom: vs(8),
    gap: vs(8),
  },
  row: {
    minHeight: ms(56),
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(14),
    paddingVertical: vs(10),
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
  label: {
    fontSize: fontSize(14),
    lineHeight: lineHeight(14, 1.35),
  },
  hint: {
    fontSize: fontSize(12),
    lineHeight: lineHeight(12, 1.35),
  },
});
