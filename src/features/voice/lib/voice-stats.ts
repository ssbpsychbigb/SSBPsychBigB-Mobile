/**
 * Reads WebRTC stats from mediasoup / react-native-webrtc reports.
 * Phone getStats() returns a Map, not a plain object.
 */

export type VoiceStatsReport = {
  forEach?: (fn: (entry: Record<string, unknown>, key?: string) => void) => void;
  values?: () => Iterable<unknown>;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') {
    return null;
  }
  if (Array.isArray(value)) {
    return asRecord(value[1] ?? value[0]);
  }
  return value as Record<string, unknown>;
}

/**
 * Walks every stats row, including Map reports from React Native.
 */
export function eachVoiceStat(
  report: unknown,
  visit: (entry: Record<string, unknown>) => void,
): void {
  if (!report) {
    return;
  }
  if (typeof (report as VoiceStatsReport).forEach === 'function') {
    (report as VoiceStatsReport).forEach?.((entry) => {
      const row = asRecord(entry);
      if (row) {
        visit(row);
      }
    });
    return;
  }
  if (typeof (report as VoiceStatsReport).values === 'function') {
    for (const entry of (report as VoiceStatsReport).values?.() || []) {
      const row = asRecord(entry);
      if (row) {
        visit(row);
      }
    }
    return;
  }
  if (Array.isArray(report)) {
    report.forEach((entry) => {
      const row = asRecord(entry);
      if (row) {
        visit(row);
      }
    });
    return;
  }
  if (typeof report === 'object') {
    Object.values(report as Record<string, unknown>).forEach((entry) => {
      const row = asRecord(entry);
      if (row) {
        visit(row);
      }
    });
  }
}

function readLevel(entry: Record<string, unknown>): number | null {
  const raw = entry.audioLevel ?? entry.audio_level;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  return null;
}

/**
 * Highest audio level in a stats report. Falls back to energy change.
 */
export function readVoiceLevel(
  report: unknown,
  previousEnergy: number | null,
): { level: number; energy: number | null } {
  let level = 0;
  let energy: number | null = null;
  let bytes = 0;

  eachVoiceStat(report, (entry) => {
    const nextLevel = readLevel(entry);
    if (nextLevel != null) {
      level = Math.max(level, nextLevel);
    }
    if (typeof entry.totalAudioEnergy === 'number') {
      energy = Math.max(energy ?? 0, Number(entry.totalAudioEnergy));
    }
    const type = String(entry.type || '');
    if (
      (type === 'outbound-rtp' || type === 'inbound-rtp') &&
      (entry.kind === 'audio' || entry.mediaType === 'audio')
    ) {
      if (typeof entry.bytesSent === 'number') {
        bytes += Number(entry.bytesSent);
      }
      if (typeof entry.bytesReceived === 'number') {
        bytes += Number(entry.bytesReceived);
      }
    }
  });

  if (level <= 0 && energy != null && previousEnergy != null) {
    const delta = Math.max(0, energy - previousEnergy);
    level = Math.min(1, delta * 8);
  } else if (level <= 0 && bytes > 0 && previousEnergy == null) {
    level = 0;
  }

  return { level, energy: energy ?? previousEnergy };
}
