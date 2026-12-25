/**
 * Story overlay text placement and style. Values stay in 0–1 canvas space
 * so compose preview and the full-screen viewer stay aligned.
 */

import { resolveFontFamily, type FontFamilyKey } from '@/shared/constants/fonts';

export type StoryOverlayAlign = 'left' | 'center' | 'right';

export type StoryOverlayStyle = {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  fontFamily: FontFamilyKey;
  fontSize: number;
  color: string;
  textAlign: StoryOverlayAlign;
  backgroundColor: string;
};

export const STORY_OVERLAY_COLORS = [
  '#FFFFFF',
  '#111827',
  '#FF3B30',
  '#FFCC00',
  '#34C759',
  '#007AFF',
  '#AF52DE',
] as const;

export const STORY_OVERLAY_SIZES = [
  { key: 's', label: 'S', size: 18 },
  { key: 'm', label: 'M', size: 24 },
  { key: 'l', label: 'L', size: 32 },
] as const;

export const STORY_OVERLAY_FONTS: { key: FontFamilyKey; label: string }[] = [
  { key: 'regular', label: 'Regular' },
  { key: 'semibold', label: 'Medium' },
  { key: 'bold', label: 'Bold' },
  { key: 'extraBold', label: 'Heavy' },
];

export const DEFAULT_STORY_OVERLAY_STYLE: StoryOverlayStyle = {
  x: 0.5,
  y: 0.36,
  scale: 1,
  rotation: 0,
  fontFamily: 'bold',
  fontSize: 24,
  color: '#FFFFFF',
  textAlign: 'center',
  backgroundColor: '',
};

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}

function asFont(value: unknown): FontFamilyKey {
  const key = String(value || '');
  if (
    key === 'regular' ||
    key === 'medium' ||
    key === 'semibold' ||
    key === 'bold' ||
    key === 'extraBold'
  ) {
    return key;
  }
  return 'bold';
}

function asAlign(value: unknown): StoryOverlayAlign {
  if (value === 'left' || value === 'right') {
    return value;
  }
  return 'center';
}

/**
 * Fill missing overlay fields so older stories still render.
 */
export function normalizeStoryOverlayStyle(
  raw?: Partial<StoryOverlayStyle> | null,
): StoryOverlayStyle {
  const base = DEFAULT_STORY_OVERLAY_STYLE;
  return {
    x: clamp(Number(raw?.x ?? base.x), 0.08, 0.92),
    y: clamp(Number(raw?.y ?? base.y), 0.1, 0.9),
    scale: clamp(Number(raw?.scale ?? base.scale), 0.6, 2.2),
    rotation: clamp(Number(raw?.rotation ?? base.rotation), -180, 180),
    fontFamily: asFont(raw?.fontFamily),
    fontSize: clamp(Number(raw?.fontSize ?? base.fontSize), 14, 42),
    color: String(raw?.color || base.color).slice(0, 16),
    textAlign: asAlign(raw?.textAlign),
    backgroundColor: String(raw?.backgroundColor || '').slice(0, 32),
  };
}

export function overlayFontFamily(style: StoryOverlayStyle): string {
  return resolveFontFamily(style.fontFamily);
}
