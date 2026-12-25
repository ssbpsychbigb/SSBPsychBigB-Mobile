/**
 * Communities live channels — fixed study rooms from the server.
 */

import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Radio } from 'lucide-react-native';

import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useVoiceRoomsQuery } from '@/features/voice/hooks/useVoiceRoomsQuery';
import type { VoiceRoom } from '@/features/voice/api/voice.api';
import { setPendingVoiceRoom } from '@/features/voice/lib/pending-room';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Spinner } from '@/shared/ui';
import { showToast } from '@/shared/ui/toast';

type Props = {
  onNeedLogin: (roomId: string) => void;
};

/**
 * Always-on rooms. Users cannot create a new room.
 */
export function CommunityLiveChannels({ onNeedLogin }: Props) {
  const theme = useTheme();
  const roomsQuery = useVoiceRoomsQuery();
  const rooms = roomsQuery.data?.rooms ?? [];
  const ready = roomsQuery.data?.ready !== false;

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <View style={styles.titleRow}>
          <Radio color={theme.colors.primary} size={ms(16)} />
          <AppText variant="label" weight="bold">
            Live Channels
          </AppText>
        </View>
        <Pressable
          accessibilityLabel="About live channels"
          hitSlop={ms(8)}
          onPress={() =>
            showToast.info(
              'Always-on rooms',
              'Pick a channel and tap Join. Allow the mic when asked. New rooms cannot be created.',
            )
          }
          style={[
            styles.info,
            {
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surface,
            },
          ]}>
          <AppText color="secondary" variant="caption" weight="semibold">
            About
          </AppText>
        </Pressable>
      </View>
      {!ready ? (
        <AppText color="danger" variant="caption">
          Voice server is not ready yet.
        </AppText>
      ) : null}
      {roomsQuery.isLoading ? <Spinner size="small" /> : null}
      <View style={styles.grid}>
        {rooms.map((room) => (
          <LiveChannelCard key={room.id} onNeedLogin={onNeedLogin} room={room} />
        ))}
      </View>
    </View>
  );
}

function LiveChannelCard({
  room,
  onNeedLogin,
}: {
  room: VoiceRoom;
  onNeedLogin: (roomId: string) => void;
}) {
  const theme = useTheme();
  const token = useAuthStore((state) => state.accessToken);
  const goRoot = useRootNavigate();
  const privateRoom = room.access === 'private';
  const live = (room.liveCount ?? 0) > 0;
  const [pressed, setPressed] = useState(false);

  const openRoom = () => {
    if (!token) {
      setPendingVoiceRoom(room.id);
      onNeedLogin(room.id);
      return;
    }
    goRoot('VoiceRoom', { roomId: room.id });
  };

  return (
    <Pressable
      onPress={openRoom}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          opacity: pressed ? 0.92 : 1,
        },
      ]}>
      <View style={styles.cardTop}>
        <View
          style={[
            styles.livePill,
            {
              backgroundColor: live
                ? theme.colors.primaryMuted
                : theme.colors.background,
            },
          ]}>
          <View
            style={[
              styles.liveDot,
              {
                backgroundColor: live
                  ? theme.colors.danger
                  : theme.colors.textMuted,
              },
            ]}
          />
          <AppText color={live ? 'brand' : 'muted'} variant="caption" weight="semibold">
            {live ? `${room.liveCount} live` : 'Quiet'}
          </AppText>
        </View>
        <AppText color="muted" variant="caption">
          {privateRoom ? 'Private' : 'Open'}
        </AppText>
      </View>
      <AppText numberOfLines={2} variant="label" weight="semibold">
        {room.title}
      </AppText>
      <AppText color="muted" numberOfLines={1} variant="caption">
        {room.exam} · {room.hostName || 'BIGB mentor'}
      </AppText>
      <AppText color="secondary" numberOfLines={2} variant="caption">
        {room.blurb}
      </AppText>
      <View
        style={[styles.join, { backgroundColor: theme.colors.primary }]}>
        <AppText color="inverse" variant="caption" weight="semibold">
          {privateRoom ? 'Request to join' : 'Join the voice chat'}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: vs(10),
    marginBottom: vs(8),
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: s(8),
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
  },
  info: {
    minHeight: ms(32),
    paddingHorizontal: s(10),
    borderRadius: ms(999),
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  grid: {
    gap: vs(8),
  },
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(18),
    paddingHorizontal: s(14),
    paddingVertical: vs(12),
    gap: vs(4),
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: vs(2),
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    paddingHorizontal: s(8),
    paddingVertical: vs(3),
    borderRadius: ms(999),
  },
  liveDot: {
    width: ms(7),
    height: ms(7),
    borderRadius: ms(4),
  },
  join: {
    marginTop: vs(8),
    minHeight: ms(40),
    borderRadius: ms(999),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
