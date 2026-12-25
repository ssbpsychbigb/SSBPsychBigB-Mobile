/**
 * Quiet typing dots under the last mentor turn.
 */

import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { ms, s } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

/**
 * Lightweight “thinking” row — no card chrome.
 */
export function MentorTypingDots() {
  const theme = useTheme();
  const a = useRef(new Animated.Value(0)).current;
  const b = useRef(new Animated.Value(0)).current;
  const c = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulse = (value: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration: 280,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 280,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
      );

    const loops = [pulse(a, 0), pulse(b, 120), pulse(c, 240)];
    loops.forEach((loop) => loop.start());
    return () => loops.forEach((loop) => loop.stop());
  }, [a, b, c]);

  const dot = (value: Animated.Value) => ({
    opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
  });

  return (
    <View accessibilityLabel="Mentor is typing" style={styles.row}>
      <AppText color="muted" variant="caption" weight="semibold">
        Mentor
      </AppText>
      <View style={styles.dots}>
        {[a, b, c].map((value, index) => (
          <Animated.View
            key={index}
            style={[
              styles.dot,
              { backgroundColor: theme.colors.textMuted },
              dot(value),
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: s(16),
    paddingBottom: ms(8),
    gap: ms(8),
  },
  dots: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(5),
  },
  dot: {
    width: ms(6),
    height: ms(6),
    borderRadius: ms(3),
  },
});
