/**
 * Sticky mentor composer — single rounded field + send (ChatGPT pattern).
 */

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { ArrowUp } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { resolveFontFamily } from '@/shared/constants/fonts';
import { fontSize, ms, s, vs } from '@/shared/lib/responsive';
import { useTabBarInset } from '@/shared/lib/use-tab-bar-inset';
import { useTheme } from '@/shared/theme';

export type MentorComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  busy?: boolean;
  placeholder?: string;
};

/**
 * Always visible above the home indicator / tab bar.
 */
export function MentorComposer({
  value,
  onChange,
  onSend,
  busy,
  placeholder = 'Message Mentor…',
}: MentorComposerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const tabInset = useTabBarInset();
  const canSend = Boolean(value.trim()) && !busy;
  const bottomPad =
    tabInset > 0 ? tabInset + vs(8) : Math.max(insets.bottom, vs(10));

  return (
    <View
      style={[
        styles.shell,
        {
          backgroundColor: theme.colors.background,
          borderTopColor: theme.colors.border,
          paddingBottom: bottomPad,
        },
      ]}>
      <View
        style={[
          styles.field,
          {
            backgroundColor:
              theme.mode === 'dark'
                ? theme.colors.surface
                : theme.palette.neutral[50],
            borderColor: theme.colors.border,
          },
        ]}>
        <TextInput
          editable={!busy}
          multiline
          onChangeText={onChange}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              fontFamily: resolveFontFamily('regular'),
            },
          ]}
          value={value}
        />
        <Pressable
          accessibilityLabel="Send"
          accessibilityRole="button"
          disabled={!canSend}
          hitSlop={ms(6)}
          onPress={onSend}
          style={({ pressed }) => [
            styles.send,
            {
              backgroundColor: canSend
                ? theme.colors.primary
                : theme.colors.border,
              opacity: pressed && canSend ? 0.88 : 1,
            },
          ]}>
          {busy ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <ArrowUp color="#FFFFFF" size={ms(18)} strokeWidth={2.6} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: vs(10),
    paddingHorizontal: s(14),
  },
  field: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: ms(8),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(24),
    paddingLeft: ms(16),
    paddingRight: ms(6),
    paddingVertical: ms(6),
    minHeight: ms(52),
  },
  input: {
    flex: 1,
    maxHeight: vs(120),
    paddingVertical: ms(10),
    fontSize: fontSize(16),
    lineHeight: fontSize(22),
  },
  send: {
    width: ms(38),
    height: ms(38),
    borderRadius: ms(19),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
