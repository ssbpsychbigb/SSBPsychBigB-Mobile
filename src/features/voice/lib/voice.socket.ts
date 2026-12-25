/**
 * Voice room socket events on the existing chat socket.
 */

import {
  connectChatSocket,
  emitSocketAck,
  getChatSocket,
} from '@/features/message/lib/chat.socket';

export type VoicePeer = {
  peerId: string;
  userId: string;
  name: string;
  muted: boolean;
  producers?: Array<{ producerId: string; peerId: string }>;
};

export type VoiceJoinResult = {
  ok: boolean;
  error?: string;
  room?: { id: string; title: string; liveCount: number };
  rtpCapabilities?: unknown;
  peers?: VoicePeer[];
  self?: VoicePeer;
};

function socketOrThrow(token: string) {
  return getChatSocket() || connectChatSocket(token);
}

export async function voiceJoin(token: string, roomId: string) {
  socketOrThrow(token);
  return emitSocketAck<VoiceJoinResult>('voice:join', { roomId });
}

export async function voiceLeave(token: string) {
  socketOrThrow(token);
  return emitSocketAck<{ ok: boolean }>('voice:leave', {});
}

export async function voiceCreateTransport(
  token: string,
  direction: 'send' | 'recv',
) {
  socketOrThrow(token);
  return emitSocketAck<{
    ok: boolean;
    error?: string;
    transport?: {
      id: string;
      iceParameters: unknown;
      iceCandidates: unknown;
      dtlsParameters: unknown;
    };
  }>('voice:create-transport', { direction });
}

export async function voiceConnectTransport(
  token: string,
  transportId: string,
  dtlsParameters: unknown,
) {
  socketOrThrow(token);
  return emitSocketAck<{ ok: boolean; error?: string }>(
    'voice:connect-transport',
    { transportId, dtlsParameters },
  );
}

export async function voiceProduce(
  token: string,
  payload: { transportId: string; rtpParameters: unknown; paused?: boolean },
) {
  socketOrThrow(token);
  return emitSocketAck<{ ok: boolean; error?: string; producerId?: string }>(
    'voice:produce',
    payload,
  );
}

export async function voiceConsume(
  token: string,
  payload: {
    transportId: string;
    producerId: string;
    rtpCapabilities: unknown;
  },
) {
  socketOrThrow(token);
  return emitSocketAck<{
    ok: boolean;
    error?: string;
    consumer?: {
      id: string;
      producerId: string;
      kind: string;
      rtpParameters: unknown;
    };
  }>('voice:consume', payload);
}

export async function voiceResume(token: string, consumerId: string) {
  socketOrThrow(token);
  return emitSocketAck<{ ok: boolean }>('voice:resume', { consumerId });
}

export async function voiceMute(token: string, muted: boolean) {
  socketOrThrow(token);
  return emitSocketAck<{ ok: boolean; muted?: boolean }>('voice:mute', {
    muted,
  });
}

export function getVoiceSocket(token: string) {
  return socketOrThrow(token);
}

export type VoiceChatAttachment = {
  kind: 'image' | 'file';
  name: string;
  path: string;
  mime: string;
  size?: number;
  sizeLabel?: string;
};

export type VoiceChatMessage = {
  id: string;
  roomId: string;
  userId: string;
  name: string;
  text: string;
  attachment?: VoiceChatAttachment | null;
  createdAt: string;
};

export async function voiceChatJoin(token: string, roomId: string) {
  socketOrThrow(token);
  return emitSocketAck<{
    ok: boolean;
    error?: string;
    messages?: VoiceChatMessage[];
  }>('voice:chat-join', { roomId });
}

export async function voiceChatSend(
  token: string,
  roomId: string,
  payload: { text?: string; attachment?: VoiceChatAttachment | null },
) {
  socketOrThrow(token);
  return emitSocketAck<{
    ok: boolean;
    error?: string;
    message?: VoiceChatMessage;
  }>('voice:chat', { roomId, ...payload });
}
