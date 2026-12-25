/**
 * Speaking flags from WebRTC audio levels. React Native has no AudioContext.
 */

import { useEffect, useRef, useState } from 'react';

import { readVoiceLevel } from '@/features/voice/lib/voice-stats';

type StatsSource = {
  getStats: () => Promise<unknown>;
} | null;

const SPEAK_ON = 0.015;
const SPEAK_OFF = 0.008;

/**
 * Polls send and recv stats so the person talking can be highlighted.
 */
export function useVoiceActivity(
  active: boolean,
  muted: boolean,
  sendTransport: StatsSource,
  recvTransport: StatsSource,
  peerIds: string[],
) {
  const [selfSpeaking, setSelfSpeaking] = useState(false);
  const [selfLevel, setSelfLevel] = useState(0);
  const [speakingPeers, setSpeakingPeers] = useState<Record<string, boolean>>(
    {},
  );
  const selfEnergy = useRef<number | null>(null);
  const peerEnergy = useRef<number | null>(null);
  const selfHold = useRef(false);
  const peerHold = useRef(false);

  useEffect(() => {
    if (!active) {
      setSelfSpeaking(false);
      setSelfLevel(0);
      setSpeakingPeers({});
      selfEnergy.current = null;
      peerEnergy.current = null;
      selfHold.current = false;
      peerHold.current = false;
      return undefined;
    }
    let cancelled = false;
    const tick = async () => {
      try {
        if (sendTransport && !muted) {
          const sample = readVoiceLevel(
            await sendTransport.getStats(),
            selfEnergy.current,
          );
          selfEnergy.current = sample.energy;
          const speaking = selfHold.current
            ? sample.level > SPEAK_OFF
            : sample.level > SPEAK_ON;
          selfHold.current = speaking;
          if (!cancelled) {
            setSelfSpeaking(speaking);
            setSelfLevel(Math.min(1, sample.level / 0.12));
          }
        } else if (!cancelled) {
          selfHold.current = false;
          setSelfSpeaking(false);
          setSelfLevel(0);
        }

        if (recvTransport) {
          const sample = readVoiceLevel(
            await recvTransport.getStats(),
            peerEnergy.current,
          );
          peerEnergy.current = sample.energy;
          const speaking = peerHold.current
            ? sample.level > SPEAK_OFF
            : sample.level > SPEAK_ON;
          peerHold.current = speaking;
          const next: Record<string, boolean> = {};
          if (speaking && peerIds[0]) {
            next[peerIds[0]] = true;
          }
          if (!cancelled) {
            setSpeakingPeers(next);
          }
        }
      } catch {
        /* stats not ready */
      }
    };
    void tick();
    const id = setInterval(() => {
      void tick();
    }, 220);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [active, muted, peerIds, recvTransport, sendTransport]);

  return {
    selfSpeaking: muted ? false : selfSpeaking,
    selfLevel: muted ? 0 : selfLevel,
    speakingPeers,
  };
}
