/**
 * Live text chat for a voice channel.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { connectChatSocket } from '@/features/message/lib/chat.socket';
import { playChatPing } from '@/features/voice/lib/voice-ping';
import {
  getVoiceSocket,
  voiceChatJoin,
  voiceChatSend,
  type VoiceChatMessage,
} from '@/features/voice/lib/voice.socket';

export function useVoiceChannelChat(roomId: string, enabled: boolean) {
  const token = useAuthStore((state) => state.accessToken);
  const selfId = useAuthStore((state) => state.user?.id);
  const [messages, setMessages] = useState<VoiceChatMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const readyRef = useRef(false);

  useEffect(() => {
    if (!token || !roomId || !enabled) {
      setMessages([]);
      readyRef.current = false;
      return undefined;
    }
    connectChatSocket(token);
    let cancelled = false;
    readyRef.current = false;
    void voiceChatJoin(token, roomId).then((res) => {
      if (!cancelled && res.ok) {
        setMessages(res.messages || []);
      }
      readyRef.current = true;
    });
    const socket = getVoiceSocket(token);
    if (!socket) {
      return undefined;
    }
    const onMessage = (...args: unknown[]) => {
      const payload = (args[0] || {}) as { message?: VoiceChatMessage };
      const row = payload.message;
      if (!row || row.roomId !== roomId) return;
      setMessages((prev) => {
        if (prev.some((item) => item.id === row.id)) return prev;
        if (readyRef.current && row.userId !== selfId) playChatPing();
        return [...prev, row];
      });
    };
    socket.on('voice:chat-message', onMessage);
    return () => {
      cancelled = true;
      socket.off('voice:chat-message', onMessage);
    };
  }, [enabled, roomId, selfId, token]);

  const send = useCallback(
    async (text: string, attachment?: VoiceChatMessage['attachment']) => {
      if (!token || !roomId) return;
      const trimmed = text.trim();
      if (!trimmed && !attachment) return;
      setSending(true);
      setError(null);
      try {
        const res = await voiceChatSend(token, roomId, {
          text: trimmed,
          attachment: attachment || null,
        });
        if (!res.ok || !res.message) {
          throw new Error(res.error || 'Could not send that message.');
        }
        setMessages((prev) =>
          prev.some((item) => item.id === res.message!.id)
            ? prev
            : [...prev, res.message!],
        );
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Could not send that message.';
        setError(message);
        throw err;
      } finally {
        setSending(false);
      }
    },
    [roomId, token],
  );

  return { messages, sending, error, send, enabled: Boolean(token) };
}
