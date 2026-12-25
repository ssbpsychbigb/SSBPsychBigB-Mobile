/**
 * Theme-aware screen scaffold with safe-area insets.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Keyboard, Platform, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useScreenTopPadding } from '@/shared/lib/safe-area';
import { useTabBarInset } from '@/shared/lib/use-tab-bar-inset';
import { useTheme } from '@/shared/theme';
import { KeyboardAwareScrollView } from '@/shared/ui/KeyboardAwareScrollView';
import { usePullToRefresh } from '@/shared/ui/usePullToRefresh';

const noop = () => undefined;

export type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
  /** Apply top safe-area inset (default true). */
  safeTop?: boolean;
  /** Apply bottom safe-area inset (default true; set false inside tab screens). */
  safeBottom?: boolean;
  style?: ViewStyle;
  contentStyle?: ViewStyle;
  /** Pull-to-refresh (only when `scroll` is true). */
  refreshing?: boolean;
  onRefresh?: () => void | Promise<void>;
};

/**
 * Full-screen layout that respects safe areas and theme background.
 * * Top inset is applied last so caller `style` cannot collapse it under the status bar.
 */
export function Screen({
  children,
  scroll = false,
  padded = true,
  safeTop = true,
  safeBottom = true,
  style,
  contentStyle,
  refreshing = false,
  onRefresh,
}: ScreenProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const topPadding = useScreenTopPadding();
  const tabBarInset = useTabBarInset();
  const frameRef = useRef<View>(null);
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const refreshControl = usePullToRefresh(onRefresh ?? noop, { refreshing });

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    const measure = () => {
      const metrics = Keyboard.metrics();
      const node = frameRef.current;
      if (!metrics || !node) {
        setKeyboardOverlap(0);
        return;
      }
      node.measureInWindow((_x, y, _width, height) => {
        setKeyboardOverlap(Math.max(0, Math.round(y + height - metrics.screenY)));
      });
    };

    const showSub = Keyboard.addListener('keyboardDidShow', () => {
      measure();
      requestAnimationFrame(measure);
      setTimeout(measure, 80);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardOverlap(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const containerStyle: ViewStyle = {
    flex: 1,
    backgroundColor: theme.colors.background,
    paddingBottom: (safeBottom ? insets.bottom : 0) + keyboardOverlap,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };

  const bodyStyle: ViewStyle = {
    ...(padded
      ? {
          paddingHorizontal: theme.spacing.lg,
          paddingBottom: theme.spacing.lg,
        }
      : {}),
    ...contentStyle,
  };

  const frameStyle = [
    containerStyle,
    style,
    safeTop ? { paddingTop: topPadding } : null,
  ];

  if (scroll) {
    const contentPad =
      typeof bodyStyle.paddingBottom === 'number' ? bodyStyle.paddingBottom : 0;

    return (
      <View ref={frameRef} style={frameStyle}>
        <KeyboardAwareScrollView
          contentContainerStyle={[
            bodyStyle,
            { paddingBottom: contentPad + tabBarInset },
          ]}
          nestedScrollEnabled
          refreshControl={onRefresh ? refreshControl : undefined}
          showsVerticalScrollIndicator={false}>
          {children}
        </KeyboardAwareScrollView>
      </View>
    );
  }

  return (
    <View ref={frameRef} style={[frameStyle, bodyStyle]}>
      {children}
    </View>
  );
}
