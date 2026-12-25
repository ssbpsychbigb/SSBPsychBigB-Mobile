/**
 * Voice room stage. Chat opens as a sheet on the phone.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { launchImageLibrary } from 'react-native-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ImagePlus,
  Info,
  MessageSquare,
  Mic,
  MicOff,
  Paperclip,
  PhoneOff,
  Send,
  X,
} from 'lucide-react-native';

import type { RootStackParamList } from '@/app/navigation/types';
import { toMultipartFilePart } from '@/features/auth/lib/upload-asset';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { chatApi } from '@/features/message/api/chat.api';
import { useVoiceActivity } from '@/features/voice/hooks/useVoiceActivity';
import { useVoiceChannelChat } from '@/features/voice/hooks/useVoiceChannelChat';
import { useVoiceRoomsQuery } from '@/features/voice/hooks/useVoiceRoomsQuery';
import { useVoiceSession } from '@/features/voice/hooks/useVoiceSession';
import { playJoinPing } from '@/features/voice/lib/voice-ping';
import type { VoiceChatMessage } from '@/features/voice/lib/voice.socket';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import {
  AppText,
  Button,
  SocialStackChrome,
  useKeyboardHeight,
} from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

type Props = NativeStackScreenProps<RootStackParamList, 'VoiceRoom'>;

type Notice = { id: string; name: string; kind: 'joined' | 'left' };

/**
 * Join, mute, hear others, and chat in one study room.
 */
export function VoiceRoomScreen({ navigation, route }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const token = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const { roomId } = route.params;
  const roomsQuery = useVoiceRoomsQuery();
  const session = useVoiceSession();
  const chat = useVoiceChannelChat(roomId, Boolean(token));
  const peerKey = session.peers.map((peer) => peer.peerId).join('|');
  const peerIds = useMemo(
    () => session.peers.map((peer) => peer.peerId),
    [peerKey],
  );
  const activity = useVoiceActivity(
    Boolean(session.roomId),
    session.muted,
    session.sendTransport,
    session.recvTransport,
    peerIds,
  );
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [unread, setUnread] = useState(0);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [attaching, setAttaching] = useState(false);
  const keyboard = useKeyboardHeight(chatOpen && Platform.OS === 'ios');
  const seenCount = useRef(0);
  const chatScroll = useRef<ScrollView>(null);
  const knownPeers = useRef(new Map<string, string>());
  const primed = useRef(false);
  const room = roomsQuery.data?.rooms.find((row) => row.id === roomId);
  const inRoom = session.roomId === roomId;
  const people = inRoom ? session.peers.length + 1 : room?.liveCount ?? 0;
  const speakerName = inRoom
    ? activity.selfSpeaking
      ? user?.fullName || 'You'
      : session.peers.find((peer) => activity.speakingPeers[peer.peerId])?.name
    : undefined;

  useEffect(() => {
    if (!chatOpen) return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setChatOpen(false);
      return true;
    });
    return () => sub.remove();
  }, [chatOpen]);

  useEffect(() => {
    const count = chat.messages.length;
    if (chatOpen) {
      seenCount.current = count;
      setUnread(0);
      const scroll = () => chatScroll.current?.scrollToEnd({ animated: false });
      requestAnimationFrame(scroll);
      const timer = setTimeout(scroll, 180);
      return () => clearTimeout(timer);
      return;
    }
    setUnread(Math.max(0, count - seenCount.current));
  }, [chat.messages.length, chatOpen]);

  useEffect(() => {
    if (!inRoom) {
      primed.current = false;
      knownPeers.current = new Map();
      return;
    }
    const next = new Map(session.peers.map((peer) => [peer.peerId, peer.name]));
    if (!primed.current) {
      knownPeers.current = next;
      primed.current = true;
      return;
    }
    const incoming: Notice[] = [];
    for (const [peerId, name] of next) {
      if (!knownPeers.current.has(peerId)) {
        incoming.push({ id: `${peerId}-in-${Date.now()}`, name, kind: 'joined' });
      }
    }
    for (const [peerId, name] of knownPeers.current) {
      if (!next.has(peerId)) {
        incoming.push({ id: `${peerId}-out-${Date.now()}`, name, kind: 'left' });
      }
    }
    knownPeers.current = next;
    if (!incoming.length) return;
    incoming.forEach((item) => playJoinPing(item.kind));
    setNotices((prev) => [...prev, ...incoming].slice(-4));
  }, [inRoom, session.peers]);

  useEffect(() => {
    const unsub = navigation.addListener('beforeRemove', () => {
      void session.leave();
    });
    return unsub;
  }, [navigation, session]);

  const leaveAndBack = async () => {
    await session.leave();
    if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const attach = async (kind: 'photo' | 'file') => {
    if (!token || attaching || chat.sending) return;
    setAttaching(true);
    try {
      const result = await launchImageLibrary({
        mediaType: kind === 'photo' ? 'photo' : 'mixed',
        selectionLimit: 1,
        quality: 0.8,
      });
      const asset = result.assets?.[0];
      if (result.didCancel || !asset?.uri) return;
      const formData = new FormData();
      formData.append(
        'file',
        toMultipartFilePart(
          {
            uri: asset.uri,
            type: asset.type,
            name: asset.fileName,
          },
          'file',
        ) as unknown as Blob,
      );
      const uploaded = await chatApi.uploadFile(formData, token);
      await chat.send(draft, {
        kind: uploaded.kind,
        name: uploaded.name,
        path: uploaded.path,
        mime: uploaded.mime,
        size: uploaded.size,
        sizeLabel: uploaded.sizeLabel,
      });
      setDraft('');
    } catch (error) {
      showErrorToast(error, 'Could not send that attachment.', 'Room chat');
    } finally {
      setAttaching(false);
    }
  };

  const sendDraft = async () => {
    if (!draft.trim() || chat.sending || attaching) return;
    try {
      await chat.send(draft);
      setDraft('');
    } catch (error) {
      showErrorToast(error, 'Could not send that message.', 'Room chat');
    }
  };

  if (!token) {
    return (
      <SocialStackChrome title="Voice room">
        <AppText variant="label" weight="bold">
          Sign in to join
        </AppText>
        <AppText color="secondary" variant="caption">
          Live rooms ask you to sign in first. Private rooms use the same sign-in.
        </AppText>
      </SocialStackChrome>
    );
  }

  return (
    <View style={styles.screen}>
      <SocialStackChrome
        subtitle={room?.exam || 'Live room'}
        title={room?.title || 'Voice room'}>
        <View
          style={[
            styles.hero,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}>
          <View style={styles.heroTop}>
            <View
              style={[
                styles.livePill,
                { backgroundColor: theme.colors.primaryMuted },
              ]}>
              <View
                style={[styles.liveDot, { backgroundColor: theme.colors.danger }]}
              />
              <AppText color="brand" variant="caption" weight="bold">
                {inRoom ? 'LIVE' : 'READY'}
              </AppText>
            </View>
            <NetworkBadge status={session.network.status} label={session.network.label} />
            <Pressable
              accessibilityLabel="Room info"
              hitSlop={ms(8)}
              onPress={() =>
                showToast.info(
                  room?.title || 'Voice room',
                  room?.blurb ||
                    'Mute from the bar, open chat, or leave. The header shows if the network is stable.',
                )
              }>
              <Info color={theme.colors.textMuted} size={ms(18)} />
            </Pressable>
          </View>
          <AppText color="secondary" variant="caption">
            Hosted by {room?.hostName || 'BIGB mentor'} · {people} inside
          </AppText>
          {room?.blurb ? (
            <AppText color="secondary" variant="caption">
              {room.blurb}
            </AppText>
          ) : null}
          <AppText variant="caption" weight="semibold">
            {speakerName
              ? `${speakerName} is speaking`
              : inRoom
                ? session.muted
                  ? 'You are muted. Tap Unmute, then speak.'
                  : activity.selfSpeaking
                    ? 'Speaking'
                    : 'Mic is on. Speak and the bar will move.'
                : 'Join to hear the room'}
          </AppText>
          {inRoom && !session.muted ? (
            <View
              style={[
                styles.levelTrack,
                { backgroundColor: theme.colors.primaryMuted },
              ]}>
              <View
                style={[
                  styles.levelFill,
                  {
                    width: `${Math.max(6, Math.round(activity.selfLevel * 100))}%`,
                    backgroundColor: activity.selfSpeaking
                      ? theme.colors.primary
                      : theme.colors.success,
                  },
                ]}
              />
            </View>
          ) : null}
        </View>

        {session.error ? (
          <AppText color="danger" variant="caption">
            {session.error}
          </AppText>
        ) : null}
        {roomsQuery.data?.ready === false ? (
          <AppText color="danger" variant="caption">
            Voice server is not ready yet.
          </AppText>
        ) : null}

        {notices.map((notice) => (
          <View
            key={notice.id}
            style={[
              styles.notice,
              { backgroundColor: theme.colors.primaryMuted },
            ]}>
            <AppText variant="caption" weight="semibold">
              {notice.name} {notice.kind === 'joined' ? 'joined' : 'left'}
            </AppText>
          </View>
        ))}

        <AppText style={styles.section} weight="bold">
          People inside
        </AppText>
        {inRoom ? (
          <PersonChip
            muted={session.muted}
            name={user?.fullName || 'You'}
            speaking={activity.selfSpeaking}
            you
          />
        ) : null}
        {session.peers.map((peer) => (
          <PersonChip
            key={peer.peerId}
            muted={peer.muted}
            name={peer.name}
            speaking={Boolean(activity.speakingPeers[peer.peerId])}
          />
        ))}
        {!inRoom && !session.peers.length ? (
          <AppText color="muted" variant="caption">
            No one is in this room yet.
          </AppText>
        ) : null}

        {!inRoom ? (
          <Button
            loading={session.joining}
            onPress={() => void session.join(roomId)}
            style={styles.joinBtn}>
            {room?.access === 'private' ? 'Enter private room' : 'Join the voice chat'}
          </Button>
        ) : null}
        <View style={{ height: vs(88) + insets.bottom }} />
      </SocialStackChrome>

      {inRoom ? (
        <View
          style={[
            styles.bar,
            {
              backgroundColor: theme.colors.background,
              borderTopColor: theme.colors.border,
              paddingBottom: Math.max(insets.bottom, vs(10)),
            },
          ]}>
          <BarButton
            Icon={session.muted ? MicOff : Mic}
            label={session.muted ? 'Unmute' : 'Mute'}
            onPress={() => void session.toggleMute()}
          />
          <BarButton
            badge={unread}
            Icon={MessageSquare}
            label="Chat"
            onPress={() => setChatOpen(true)}
          />
          <BarButton
            Icon={PhoneOff}
            label="Leave"
            onPress={() => void leaveAndBack()}
            tone="danger"
          />
        </View>
      ) : null}

      {chatOpen ? (
        <View style={styles.chatLayer}>
          <Pressable
            accessibilityLabel="Close chat"
            onPress={() => setChatOpen(false)}
            style={styles.chatBackdrop}
          />
          <View
            style={[
              styles.chatSheet,
              {
                backgroundColor: theme.colors.background,
                paddingBottom:
                  keyboard > 0
                    ? vs(8)
                    : Math.max(insets.bottom, vs(12)),
                marginBottom: keyboard,
              },
            ]}>
            <View style={[styles.grabber, { backgroundColor: theme.colors.border }]} />
            <View style={styles.chatHead}>
              <View style={styles.chatHeadCopy}>
                <AppText variant="label" weight="bold">
                  Room chat
                </AppText>
                <AppText color="muted" variant="caption">
                  You stay in the room while you chat
                </AppText>
              </View>
              <Pressable
                accessibilityLabel="Close chat"
                onPress={() => setChatOpen(false)}
                style={[
                  styles.chatClose,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                ]}>
                <X color={theme.colors.text} size={ms(16)} />
              </Pressable>
            </View>
            <ScrollView
              contentContainerStyle={styles.chatListContent}
              keyboardShouldPersistTaps="handled"
            onContentSizeChange={() =>
              chatScroll.current?.scrollToEnd({ animated: false })
            }
            onLayout={() =>
              chatScroll.current?.scrollToEnd({ animated: false })
            }
              ref={chatScroll}
              style={styles.chatList}>
              {chat.messages.length === 0 ? (
                <AppText color="muted" style={styles.chatEmpty} variant="caption">
                  No messages yet. Say hello, or send a photo.
                </AppText>
              ) : null}
              {chat.messages.map((message) => (
                <ChatRow
                  key={message.id}
                  message={message}
                  mine={message.userId === user?.id}
                />
              ))}
            </ScrollView>
            {chat.error ? (
              <AppText color="danger" variant="caption">
                {chat.error}
              </AppText>
            ) : null}
            <View
              style={[
                styles.composer,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}>
              <Pressable
                accessibilityLabel="Send a photo"
                disabled={attaching || chat.sending}
                onPress={() => void attach('photo')}
                style={styles.attach}>
                <ImagePlus color={theme.colors.text} size={ms(20)} />
              </Pressable>
              <Pressable
                accessibilityLabel="Attach a file"
                disabled={attaching || chat.sending}
                onPress={() => void attach('file')}
                style={styles.attach}>
                <Paperclip color={theme.colors.text} size={ms(20)} />
              </Pressable>
              <TextInput
                onChangeText={setDraft}
                placeholder="Message the room"
                placeholderTextColor={theme.colors.textMuted}
                style={[
                  styles.input,
                  {
                    color: theme.colors.text,
                    fontFamily: resolveFontFamily('regular'),
                  },
                ]}
                value={draft}
              />
              <Pressable
                accessibilityLabel="Send"
                disabled={!draft.trim() || chat.sending || attaching}
                onPress={() => void sendDraft()}
                style={[
                  styles.send,
                  {
                    backgroundColor: theme.colors.primary,
                    opacity: !draft.trim() || chat.sending || attaching ? 0.45 : 1,
                  },
                ]}>
                {chat.sending || attaching ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Send color="#FFFFFF" size={ms(16)} />
                )}
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}
    </View>
  );
}

function NetworkBadge({
  status,
  label,
}: {
  status: string;
  label: string;
}) {
  const theme = useTheme();
  const color =
    status === 'stable'
      ? theme.colors.success
      : status === 'fair'
        ? theme.colors.warning
        : status === 'connecting'
          ? theme.colors.info
          : theme.colors.danger;
  return (
    <View style={styles.net}>
      <View style={[styles.liveDot, { backgroundColor: color }]} />
      <AppText color="secondary" variant="caption" weight="semibold">
        {label}
      </AppText>
    </View>
  );
}

function PersonChip({
  name,
  muted,
  speaking,
  you,
}: {
  name: string;
  muted: boolean;
  speaking: boolean;
  you?: boolean;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.person,
        {
          backgroundColor: speaking
            ? theme.colors.primaryMuted
            : theme.colors.surface,
          borderColor: speaking ? theme.colors.primary : theme.colors.border,
        },
      ]}>
      <View
        style={[
          styles.avatar,
          {
            backgroundColor: theme.colors.primaryMuted,
            borderColor: speaking ? theme.colors.primary : 'transparent',
          },
        ]}>
        <AppText color="brand" variant="caption" weight="bold">
          {name.slice(0, 1).toUpperCase()}
        </AppText>
      </View>
      <View style={styles.personCopy}>
        <AppText numberOfLines={1} variant="label" weight="semibold">
          {you ? `${name} (you)` : name}
        </AppText>
        <AppText
          color={speaking ? 'brand' : 'muted'}
          variant="caption"
          weight={speaking ? 'semibold' : 'regular'}>
          {speaking ? 'Speaking' : muted ? 'Muted' : 'Mic on'}
        </AppText>
      </View>
      <View
        style={[
          styles.micBadge,
          {
            backgroundColor: muted
              ? theme.colors.text
              : speaking
                ? theme.colors.primary
                : theme.colors.success,
          },
        ]}>
        {muted ? (
          <MicOff color="#FFFFFF" size={ms(12)} />
        ) : (
          <Mic color="#FFFFFF" size={ms(12)} />
        )}
      </View>
    </View>
  );
}

function BarButton({
  Icon,
  label,
  onPress,
  badge,
  tone,
}: {
  Icon: typeof Mic;
  label: string;
  onPress: () => void;
  badge?: number;
  tone?: 'danger';
}) {
  const theme = useTheme();
  return (
    <Pressable onPress={onPress} style={styles.barBtn}>
      <View
        style={[
          styles.barIcon,
          {
            backgroundColor:
              tone === 'danger' ? theme.colors.danger : theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}>
        <Icon
          color={tone === 'danger' ? '#FFFFFF' : theme.colors.text}
          size={ms(18)}
        />
        {badge ? (
          <View style={[styles.badge, { backgroundColor: theme.colors.danger }]}>
            <AppText color="inverse" variant="caption" weight="bold">
              {badge > 9 ? '9+' : String(badge)}
            </AppText>
          </View>
        ) : null}
      </View>
      <AppText variant="caption" weight="semibold">
        {label}
      </AppText>
    </Pressable>
  );
}

function chatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function ChatRow({
  message,
  mine,
}: {
  message: VoiceChatMessage;
  mine: boolean;
}) {
  const theme = useTheme();
  const image =
    message.attachment?.kind === 'image'
      ? resolveUploadUrl(message.attachment.path)
      : null;
  return (
    <View style={[styles.chatRow, mine ? styles.chatMine : styles.chatTheirs]}>
      {!mine ? (
        <AppText color="muted" variant="caption" weight="semibold">
          {message.name}
        </AppText>
      ) : null}
      <View
        style={[
          styles.bubble,
          image ? styles.bubbleMedia : null,
          mine
            ? {
                backgroundColor: theme.colors.primary,
                borderBottomRightRadius: ms(4),
              }
            : {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderWidth: StyleSheet.hairlineWidth,
                borderBottomLeftRadius: ms(4),
              },
        ]}>
        {image ? (
          <Image
            accessibilityLabel="Chat photo"
            resizeMode="cover"
            source={{ uri: image }}
            style={styles.chatImage}
          />
        ) : message.attachment ? (
          <AppText
            color={mine ? 'inverse' : 'brand'}
            style={styles.bubbleText}
            variant="caption"
            weight="semibold">
            {message.attachment.name}
          </AppText>
        ) : null}
        {message.text ? (
          <AppText
            color={mine ? 'inverse' : 'primary'}
            style={styles.bubbleText}
            variant="body">
            {message.text}
          </AppText>
        ) : null}
        {message.createdAt ? (
          <AppText
            color={mine ? 'inverse' : 'muted'}
            style={styles.bubbleTime}
            variant="caption">
            {chatTime(message.createdAt)}
          </AppText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  hero: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(18),
    paddingHorizontal: s(14),
    paddingVertical: vs(14),
    gap: vs(6),
    marginBottom: vs(12),
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
    paddingHorizontal: s(8),
    paddingVertical: vs(4),
    borderRadius: ms(999),
  },
  liveDot: {
    width: ms(7),
    height: ms(7),
    borderRadius: ms(4),
  },
  net: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(6),
  },
  notice: {
    borderRadius: ms(12),
    paddingHorizontal: s(12),
    paddingVertical: vs(8),
    marginBottom: vs(6),
  },
  section: {
    marginBottom: vs(8),
    marginTop: vs(4),
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    marginBottom: vs(8),
  },
  avatar: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  micBadge: {
    width: ms(24),
    height: ms(24),
    borderRadius: ms(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelTrack: {
    height: vs(8),
    borderRadius: ms(99),
    overflow: 'hidden',
    marginTop: vs(4),
  },
  levelFill: {
    height: '100%',
    borderRadius: ms(99),
  },
  personCopy: {
    flex: 1,
    minWidth: 0,
  },
  joinBtn: {
    marginTop: vs(8),
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: vs(10),
    paddingHorizontal: s(12),
  },
  barBtn: {
    alignItems: 'center',
    gap: vs(4),
    minWidth: s(72),
  },
  barIcon: {
    width: ms(48),
    height: ms(48),
    borderRadius: ms(24),
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: ms(16),
    height: ms(16),
    borderRadius: ms(8),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: s(3),
  },
  chatLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'flex-end',
    zIndex: 20,
  },
  chatBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.46)',
  },
  chatSheet: {
    height: '78%',
    borderTopLeftRadius: ms(24),
    borderTopRightRadius: ms(24),
    paddingHorizontal: s(16),
    paddingTop: vs(8),
    gap: vs(10),
  },
  grabber: {
    alignSelf: 'center',
    width: s(40),
    height: vs(4),
    borderRadius: 999,
  },
  chatHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: s(10),
  },
  chatHeadCopy: {
    flex: 1,
    minWidth: 0,
  },
  chatClose: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(18),
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatList: {
    flex: 1,
    overflow: 'hidden',
  },
  chatListContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
    paddingTop: vs(8),
    paddingBottom: vs(10),
    gap: vs(8),
  },
  chatEmpty: {
    textAlign: 'center',
    paddingVertical: vs(28),
  },
  chatRow: {
    gap: vs(3),
    maxWidth: '82%',
  },
  chatMine: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  chatTheirs: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  bubble: {
    borderRadius: ms(18),
    overflow: 'hidden',
    minWidth: s(72),
    maxWidth: '100%',
  },
  bubbleMedia: {
    padding: s(4),
    width: s(228),
  },
  bubbleText: {
    paddingHorizontal: s(12),
    paddingTop: vs(8),
    paddingBottom: vs(2),
  },
  bubbleTime: {
    alignSelf: 'flex-end',
    paddingHorizontal: s(10),
    paddingBottom: vs(6),
    opacity: 0.8,
  },
  chatImage: {
    width: '100%',
    height: vs(156),
    borderRadius: ms(14),
    backgroundColor: '#0D1E34',
  },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(4),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(24),
    paddingHorizontal: s(6),
    paddingVertical: vs(6),
  },
  attach: {
    width: ms(36),
    height: ms(36),
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: ms(40),
    paddingHorizontal: s(8),
  },
  send: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
