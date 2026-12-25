/**
 * Live channel list, refreshed from the chat socket occupancy event.
 */

import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/store/auth.store';
import {
  connectChatSocket,
  getChatSocket,
} from '@/features/message/lib/chat.socket';
import { voiceApi, type VoiceRoom } from '@/features/voice/api/voice.api';

export const voiceRoomsKey = ['voice', 'rooms'] as const;

export function useVoiceRoomsQuery() {
  const token = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: voiceRoomsKey,
    queryFn: () => voiceApi.rooms(token),
    refetchInterval: 12_000,
  });

  useEffect(() => {
    if (!token) {
      return undefined;
    }
    const socket = getChatSocket() || connectChatSocket(token);
    if (!socket) {
      return undefined;
    }
    const onRooms = (...args: unknown[]) => {
      const payload = (args[0] || {}) as { rooms?: VoiceRoom[] };
      if (!payload.rooms) {
        return;
      }
      queryClient.setQueryData(
        voiceRoomsKey,
        (prev: { rooms: VoiceRoom[]; ready?: boolean } | undefined) => ({
          rooms: payload.rooms || [],
          ready: prev?.ready ?? true,
        }),
      );
    };
    socket.on('voice:rooms', onRooms);
    return () => {
      socket.off('voice:rooms', onRooms);
    };
  }, [queryClient, token]);

  return query;
}
