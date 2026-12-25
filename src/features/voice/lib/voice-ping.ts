/**
 * Short haptic cues for join, leave, and room chat.
 * React Native has no Web Audio oscillator, so the phone uses a short pulse.
 */

import { Vibration } from 'react-native';

export function playJoinPing(kind: 'joined' | 'left' = 'joined'): void {
  Vibration.vibrate(kind === 'joined' ? 35 : 18);
}

export function playChatPing(): void {
  Vibration.vibrate(22);
}
