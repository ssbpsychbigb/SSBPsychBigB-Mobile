/**
 * Initials locked to the visual center of a circular avatar.
 * AppText line-height and Android font padding otherwise sit the letters low.
 */

import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { resolveFontFamily } from '@/shared/constants/fonts';
import { useTheme } from '@/shared/theme';

export type AvatarInitialsProps = {
  label: string;
  /** Avatar diameter in px. When omitted, size is measured from the parent. */
  size?: number;
  color?: string;
  tone?: 'inverse' | 'brand' | 'primary';
};

export function AvatarInitials({
  label,
  size,
  color,
  tone = 'inverse',
}: AvatarInitialsProps) {
  const theme = useTheme();
  const [measured, setMeasured] = useState(size ?? 32);
  const box = size ?? measured;
  const font = Math.max(9, Math.round(box * 0.36));
  const resolved =
    color ||
    (tone === 'brand'
      ? theme.colors.primary
      : tone === 'primary'
        ? theme.colors.text
        : '#FFFFFF');

  return (
    <View
      onLayout={(event) => {
        if (size) {
          return;
        }
        const next = Math.min(
          event.nativeEvent.layout.width,
          event.nativeEvent.layout.height,
        );
        if (next > 0 && Math.abs(next - measured) > 0.5) {
          setMeasured(next);
        }
      }}
      pointerEvents="none"
      style={styles.slot}>
      <Text
        allowFontScaling={false}
        style={{
          color: resolved,
          fontFamily: resolveFontFamily('semibold'),
          fontSize: font,
          lineHeight: font,
          height: font,
          includeFontPadding: false,
          textAlign: 'center',
          textAlignVertical: 'center',
          marginTop: Platform.OS === 'android' ? -Math.round(font * 0.08) : 0,
        }}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
