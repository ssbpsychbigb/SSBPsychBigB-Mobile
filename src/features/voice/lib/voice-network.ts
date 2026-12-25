/**
 * Voice network badge from transport stats. Same labels as web.
 */

import { eachVoiceStat } from '@/features/voice/lib/voice-stats';

export type VoiceNetworkStatus =
  | 'offline'
  | 'connecting'
  | 'stable'
  | 'fair'
  | 'weak';

export type VoiceNetwork = {
  status: VoiceNetworkStatus;
  label: string;
  hint: string;
  rttMs: number | null;
  lossPct: number | null;
};

export const IDLE_NETWORK: VoiceNetwork = {
  status: 'connecting',
  label: 'Connecting',
  hint: 'Linking your mic…',
  rttMs: null,
  lossPct: null,
};

function labelFor(
  status: VoiceNetworkStatus,
): Pick<VoiceNetwork, 'label' | 'hint'> {
  if (status === 'offline') {
    return { label: 'Offline', hint: 'No internet — reconnect to keep talking.' };
  }
  if (status === 'connecting') {
    return { label: 'Connecting', hint: 'Setting up a stable audio path…' };
  }
  if (status === 'weak') {
    return { label: 'Weak', hint: 'Network is weak — audio may break up.' };
  }
  if (status === 'fair') {
    return {
      label: 'Fair',
      hint: 'Connection is okay. Stay close to Wi‑Fi if you can.',
    };
  }
  return { label: 'Stable', hint: 'Network is stable.' };
}

function scoreFromMetrics(input: {
  ice?: string;
  online: boolean;
  rttMs: number | null;
  lossPct: number | null;
  jitter: number | null;
}): VoiceNetworkStatus {
  if (!input.online) return 'offline';
  const ice = input.ice || '';
  if (ice === 'failed' || ice === 'disconnected' || ice === 'closed') {
    return 'weak';
  }
  if (!ice || ice === 'new' || ice === 'connecting') return 'connecting';

  const rtt = input.rttMs;
  const loss = input.lossPct;
  const jitter = input.jitter;

  if (
    (loss != null && loss >= 8) ||
    (rtt != null && rtt >= 380) ||
    (jitter != null && jitter >= 0.05)
  ) {
    return 'weak';
  }
  if (
    (loss != null && loss >= 2.5) ||
    (rtt != null && rtt >= 160) ||
    (jitter != null && jitter >= 0.028)
  ) {
    return 'fair';
  }
  return 'stable';
}

function readReport(report: unknown): {
  rttMs: number | null;
  lossPct: number | null;
  jitter: number | null;
  flowing: boolean;
} {
  let rttMs: number | null = null;
  let lost = 0;
  let received = 0;
  let jitter: number | null = null;
  let flowing = false;

  eachVoiceStat(report, (entry) => {
    const type = String(entry.type || '');
    if (
      type === 'candidate-pair' &&
      (entry.nominated === true || entry.selected === true || entry.state === 'succeeded') &&
      typeof entry.currentRoundTripTime === 'number'
    ) {
      rttMs = Math.round(Number(entry.currentRoundTripTime) * 1000);
    }
    if (
      (type === 'outbound-rtp' || type === 'inbound-rtp') &&
      (entry.kind === 'audio' || entry.mediaType === 'audio')
    ) {
      if (typeof entry.packetsSent === 'number' && Number(entry.packetsSent) > 0) {
        flowing = true;
      }
      if (typeof entry.packetsReceived === 'number' && Number(entry.packetsReceived) > 0) {
        flowing = true;
      }
    }
    if (type === 'inbound-rtp' && (entry.kind === 'audio' || entry.mediaType === 'audio')) {
      if (typeof entry.packetsLost === 'number') lost += Number(entry.packetsLost);
      if (typeof entry.packetsReceived === 'number') {
        received += Number(entry.packetsReceived);
      }
      if (typeof entry.jitter === 'number') {
        jitter =
          jitter == null
            ? Number(entry.jitter)
            : Math.max(jitter, Number(entry.jitter));
      }
    }
  });

  const lossPct =
    received > 0
      ? Math.min(100, Math.round((lost / (lost + received)) * 1000) / 10)
      : null;
  return { rttMs, lossPct, jitter, flowing };
}

export async function sampleVoiceNetwork(
  transports: Array<{
    getStats: () => Promise<unknown>;
    connectionState?: string;
  } | null>,
  online: boolean,
): Promise<VoiceNetwork> {
  if (!online) {
    return { status: 'offline', ...labelFor('offline'), rttMs: null, lossPct: null };
  }

  const live = transports.filter(Boolean) as Array<{
    getStats: () => Promise<unknown>;
    connectionState?: string;
  }>;
  const ice =
    live
      .map((row) => row.connectionState)
      .find((state) => state && state !== 'connected' && state !== 'completed') ||
    live[0]?.connectionState;

  let rttMs: number | null = null;
  let lossPct: number | null = null;
  let jitter: number | null = null;
  let flowing = false;

  for (const transport of live) {
    try {
      const stats = await transport.getStats();
      const parsed = readReport(stats);
      if (parsed.flowing) {
        flowing = true;
      }
      if (parsed.rttMs != null) {
        rttMs = rttMs == null ? parsed.rttMs : Math.max(rttMs, parsed.rttMs);
      }
      if (parsed.lossPct != null) {
        lossPct =
          lossPct == null ? parsed.lossPct : Math.max(lossPct, parsed.lossPct);
      }
      if (parsed.jitter != null) {
        jitter = jitter == null ? parsed.jitter : Math.max(jitter, parsed.jitter);
      }
    } catch {
      /* stats not ready */
    }
  }

  const iceForScore =
    flowing && (!ice || ice === 'new' || ice === 'connecting' || ice === 'checking')
      ? 'connected'
      : ice;
  const status = scoreFromMetrics({
    ice: iceForScore,
    online,
    rttMs,
    lossPct,
    jitter,
  });
  return { status, ...labelFor(status), rttMs, lossPct };
}
