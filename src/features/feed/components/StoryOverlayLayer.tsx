/**
 * Draggable, styled story text. Position is stored as 0–1 canvas fractions.
 */

import { useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';

import {
  normalizeStoryOverlayStyle,
  overlayFontFamily,
  type StoryOverlayStyle,
} from '@/features/feed/lib/story-overlay';
import { lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { AppText } from '@/shared/ui';

export type StoryOverlayLayerProps = {
  text: string;
  style?: Partial<StoryOverlayStyle> | null;
  canvasWidth: number;
  canvasHeight: number;
  editable?: boolean;
  onMove?: (next: { x: number; y: number }) => void;
};

export function StoryOverlayLayer({
  text,
  style,
  canvasWidth,
  canvasHeight,
  editable = false,
  onMove,
}: StoryOverlayLayerProps) {
  const overlay = normalizeStoryOverlayStyle(style);
  const start = useRef({ x: overlay.x, y: overlay.y });
  const latest = useRef({ overlay, canvasWidth, canvasHeight, onMove });
  latest.current = { overlay, canvasWidth, canvasHeight, onMove };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => Boolean(latest.current.onMove),
        onMoveShouldSetPanResponder: () => Boolean(latest.current.onMove),
        onPanResponderGrant: () => {
          start.current = {
            x: latest.current.overlay.x,
            y: latest.current.overlay.y,
          };
        },
        onPanResponderMove: (_event, gesture) => {
          const width = Math.max(1, latest.current.canvasWidth);
          const height = Math.max(1, latest.current.canvasHeight);
          latest.current.onMove?.({
            x: start.current.x + gesture.dx / width,
            y: start.current.y + gesture.dy / height,
          });
        },
      }),
    [],
  );

  if (!text.trim()) {
    return null;
  }

  return (
    <View
      {...(editable ? pan.panHandlers : {})}
      pointerEvents={editable ? 'auto' : 'none'}
      style={[
        styles.wrap,
        {
          left: overlay.x * canvasWidth,
          top: overlay.y * canvasHeight,
          maxWidth: canvasWidth * 0.86,
          transform: [
            { translateX: -(canvasWidth * 0.43) },
            { translateY: -vs(18) },
            { scale: overlay.scale },
            { rotate: `${overlay.rotation}deg` },
          ],
        },
      ]}>
      <AppText
        style={[
          styles.text,
          {
            color: overlay.color,
            fontFamily: overlayFontFamily(overlay),
            fontSize: overlay.fontSize,
            lineHeight: lineHeight(overlay.fontSize, 1.2),
            textAlign: overlay.textAlign,
            backgroundColor: overlay.backgroundColor || 'transparent',
            paddingHorizontal: overlay.backgroundColor ? s(8) : 0,
            paddingVertical: overlay.backgroundColor ? vs(4) : 0,
            borderRadius: overlay.backgroundColor ? ms(8) : 0,
          },
        ]}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    zIndex: 4,
  },
  text: {
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 8,
  },
});
