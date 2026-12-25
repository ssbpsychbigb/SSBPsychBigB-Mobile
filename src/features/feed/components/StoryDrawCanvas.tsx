/**
 * Freehand draw overlay for Day Brief compose + viewer.
 */

import { useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import {
  STORY_DRAW_COLORS,
  type StoryDrawStroke,
} from '@/features/feed/lib/day-brief-constants';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type StoryDrawCanvasProps = {
  width: number;
  height: number;
  strokes: StoryDrawStroke[];
  editable?: boolean;
  onChange?: (strokes: StoryDrawStroke[]) => void;
};

function strokeToPath(stroke: StoryDrawStroke): string {
  const first = stroke.points[0];
  if (!first) {
    return '';
  }
  let d = `M ${first.x} ${first.y}`;
  for (let index = 1; index < stroke.points.length; index += 1) {
    const point = stroke.points[index];
    if (!point) {
      continue;
    }
    d += ` L ${point.x} ${point.y}`;
  }
  return d;
}

/**
 * Absolute overlay. When editable, pan draws; otherwise read-only paths.
 */
export function StoryDrawCanvas({
  width,
  height,
  strokes,
  editable = false,
  onChange,
}: StoryDrawCanvasProps) {
  const theme = useTheme();
  const [color, setColor] = useState<string>(STORY_DRAW_COLORS[0]);
  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;
  const currentRef = useRef<StoryDrawStroke | null>(null);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => editable,
      onMoveShouldSetPanResponder: () => editable,
      onPanResponderGrant: (event) => {
        if (!editable || !onChange) {
          return;
        }
        const { locationX, locationY } = event.nativeEvent;
        currentRef.current = {
          color,
          width: 3.5,
          points: [{ x: locationX, y: locationY }],
        };
        onChange([...strokesRef.current, currentRef.current]);
      },
      onPanResponderMove: (event) => {
        if (!editable || !onChange || !currentRef.current) {
          return;
        }
        const { locationX, locationY } = event.nativeEvent;
        currentRef.current = {
          ...currentRef.current,
          points: [
            ...currentRef.current.points,
            { x: locationX, y: locationY },
          ],
        };
        const next = [...strokesRef.current];
        next[next.length - 1] = currentRef.current;
        onChange(next);
      },
      onPanResponderRelease: () => {
        currentRef.current = null;
      },
    }),
  ).current;

  return (
    <View
      pointerEvents={editable ? 'auto' : 'none'}
      style={[styles.wrap, { width, height }]}
      {...(editable ? pan.panHandlers : {})}>
      <Svg height={height} width={width}>
        {strokes.map((stroke, index) => {
          const d = strokeToPath(stroke);
          if (!d) {
            return null;
          }
          return (
            <Path
              d={d}
              fill="none"
              key={`stroke-${index}`}
              stroke={stroke.color}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={stroke.width}
            />
          );
        })}
      </Svg>
      {editable ? (
        <View style={styles.tools}>
          {STORY_DRAW_COLORS.map((swatch) => (
            <Pressable
              key={swatch}
              onPress={() => setColor(swatch)}
              style={[
                styles.swatch,
                {
                  backgroundColor: swatch,
                  borderColor:
                    color === swatch ? theme.colors.text : 'transparent',
                },
              ]}
            />
          ))}
          <Pressable
            onPress={() => onChange?.([])}
            style={[styles.clear, { backgroundColor: theme.colors.background }]}>
            <AppText variant="caption" weight="semibold">
              Clear
            </AppText>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export function parseDrawingSticker(value?: string): StoryDrawStroke[] {
  if (!value) {
    return [];
  }
  try {
    const parsed = JSON.parse(value) as StoryDrawStroke[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  tools: {
    position: 'absolute',
    left: s(8),
    right: s(8),
    bottom: vs(8),
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
  },
  swatch: {
    width: ms(22),
    height: ms(22),
    borderRadius: ms(11),
    borderWidth: 2,
  },
  clear: {
    marginLeft: 'auto',
    paddingHorizontal: s(10),
    paddingVertical: vs(4),
    borderRadius: ms(12),
  },
});
