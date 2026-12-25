/**
 * Live voice rooms — same contract as web `voice.api.ts`.
 */

import { apiRequest } from '@/shared/api';

export type VoiceRoom = {
  id: string;
  title: string;
  blurb: string;
  exam: string;
  liveCount: number;
  communityName?: string;
  communitySlug?: string;
  hostName?: string;
  access?: 'open' | 'private';
};

export const voiceApi = {
  rooms(token?: string | null) {
    return apiRequest<{ rooms: VoiceRoom[]; ready: boolean }>('/voice/rooms', {
      token,
    });
  },
};
