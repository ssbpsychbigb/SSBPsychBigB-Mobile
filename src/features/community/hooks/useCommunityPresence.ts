/**
 * Live online map for club members, using the chat presence socket.
 */

import { useEffect, useMemo, useState } from 'react';

import { useAuthStore } from '@/features/auth/store/auth.store';
import {
  bindChatSocketHandlers,
  connectChatSocket,
  pingPresence,
} from '@/features/message/lib/chat.socket';

/**
 * Pings the same presence channel the inbox already uses.
 */
export function useCommunityPresence(userIds: string[]) {
  const token = useAuthStore((state) => state.accessToken);
  const viewerId = useAuthStore((state) => state.user?.id);
  const [map, setMap] = useState<Record<string, boolean>>({});
  const key = [...new Set(userIds.filter(Boolean))].slice(0, 50).join('|');
  const ids = useMemo(() => (key ? key.split('|') : []), [key]);

  useEffect(() => {
    if (viewerId) {
      setMap((prev) => ({ ...prev, [viewerId]: true }));
    }
    if (!token) {
      return undefined;
    }
    const live = connectChatSocket(token);
    const unbind = bindChatSocketHandlers({
      onPresenceUpdate: ({ userId, online }) => {
        setMap((prev) => ({ ...prev, [userId]: online }));
      },
      onPresenceSnapshot: ({ online }) => {
        setMap((prev) => ({
          ...prev,
          ...online,
          ...(viewerId ? { [viewerId]: true } : {}),
        }));
      },
    });
    const ping = () => pingPresence(ids);
    ping();
    live?.on('connect', ping);
    const timer = setInterval(ping, 20_000);
    return () => {
      live?.off('connect', ping);
      unbind();
      clearInterval(timer);
    };
  }, [ids, token, viewerId]);

  return map;
}
