/**
 * Story sticker chip placed at stored x/y. Compose can drag it.
 */

import { useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';

import { ms, s, vs } from '@/shared/lib/responsive';
import { AppText } from '@/shared/ui';

export type StoryStickerLayerProps = {
  label: string;
  x: number;
  y: number;
  canvasWidth: number;
  canvasHeight: number;
  editable?: boolean;
  onMove?: (next: { x: number; y: number }) => void;
};

export function StoryStickerLayer({
  label,
  x,
  y,
  canvasWidth,
  canvasHeight,
  editable = false,
  onMove,
}: StoryStickerLayerProps) {
  const start = useRef({ x, y });
  const latest = useRef({ x, y, canvasWidth, canvasHeight, onMove });
  latest.current = { x, y, canvasWidth, canvasHeight, onMove };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => Boolean(latest.current.onMove),
        onMoveShouldSetPanResponder: () => Boolean(latest.current.onMove),
        onPanResponderGrant: () => {
          start.current = { x: latest.current.x, y: latest.current.y };
        },
        onPanResponderMove: (_event, gesture) => {
          const width = Math.max(1, latest.current.canvasWidth);
          const height = Math.max(1, latest.current.canvasHeight);
          latest.current.onMove?.({
            x: Math.min(0.92, Math.max(0.08, start.current.x + gesture.dx / width)),
            y: Math.min(0.9, Math.max(0.1, start.current.y + gesture.dy / height)),
          });
        },
      }),
    [],
  );

  return (
    <View
      {...(editable ? pan.panHandlers : {})}
      pointerEvents={editable ? 'auto' : 'none'}
      style={[
        styles.chip,
        {
          left: x * canvasWidth,
          top: y * canvasHeight,
        },
      ]}>
      <AppText color="inverse" variant="caption" weight="semibold">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    position: 'absolute',
    zIndex: 3,
    transform: [{ translateX: -s(70) }, { translateY: -vs(14) }],
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: ms(999),
    paddingHorizontal: s(12),
    paddingVertical: vs(7),
    maxWidth: s(220),
  },
});
