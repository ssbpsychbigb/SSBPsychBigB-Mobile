/**
 * In-app post share — recent BIGB chats, copy link, then the phone share sheet.
 * Opening loads links with record:false. Count only after send, copy, or a finished phone share.
 */

import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Search, Share2 } from 'lucide-react-native';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { feedApi } from '@/features/feed/api/feed.api';
import { feedKeys } from '@/features/feed/hooks/useFeedQueries';
import { bookmarkKeys, postKeys, trashKeys } from '@/features/feed/hooks/usePostQueries';
import type { FeedPost, SharePayload } from '@/features/feed/types/feed.types';
import { getUserInitials } from '@/features/home/lib/user-initials';
import { chatApi } from '@/features/message/api/chat.api';
import {
  buildSharedPostText,
  sharedPostCaption,
} from '@/features/message/lib/shared-post-message';
import type { ChatPerson, Conversation } from '@/features/message/types/chat.types';
import { profilePostKeys } from '@/features/profile/api/profile.api';
import { reelKeys } from '@/features/reels/hooks/useReelsQueries';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { fontSize, ms, s, vs } from '@/shared/lib/responsive';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AppText, AvatarFace, KeyboardSheet } from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

type ShareTarget = {
  key: string;
  peerId: string;
  conversationId?: string;
  name: string;
  username: string;
  photo?: string | null;
};

export type PostShareSheetProps = {
  postId: string | null;
  onClose: () => void;
};

function personTarget(person: ChatPerson): ShareTarget {
  return {
    key: `p-${person.id}`,
    peerId: person.id,
    name: person.name,
    username: person.username,
    photo: person.profilePhotoPath,
  };
}

function conversationTarget(row: Conversation): ShareTarget | null {
  const peerId = row.peer?.id;
  if (!peerId || row.type === 'group') {
    return null;
  }
  return {
    key: `c-${row.id}`,
    peerId,
    conversationId: row.id,
    name: row.name || row.peer?.name || 'Member',
    username: row.username || row.peer?.username || '',
    photo: row.profilePhotoPath || row.peer?.profilePhotoPath,
  };
}

export function PostShareSheet({ postId, onClose }: PostShareSheetProps) {
  const theme = useTheme();
  const token = useAuthStore((state) => state.accessToken);
  const queryClient = useQueryClient();
  const visible = Boolean(postId);

  const [payload, setPayload] = useState<SharePayload | null>(null);
  const [post, setPost] = useState<FeedPost | null>(null);
  const [loading, setLoading] = useState(false);
  const [recorded, setRecorded] = useState(false);
  const [query, setQuery] = useState('');
  const [recents, setRecents] = useState<ShareTarget[]>([]);
  const [people, setPeople] = useState<ShareTarget[]>([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<ShareTarget[]>([]);
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!postId || !token) {
      setPayload(null);
      setRecorded(false);
      setQuery('');
      setSelected([]);
      setCopied(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setPayload(null);
    setPost(null);
    setRecorded(false);
    setQuery('');
    setSelected([]);
    setCopied(false);

    void Promise.all([
      feedApi.sharePost(postId, token, false),
      feedApi.getPost(postId, token).catch(() => null),
    ])
      .then(([next, detail]) => {
        if (!cancelled) {
          setPayload(next);
          setPost(detail);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          showErrorToast(error, 'Could not prepare this share.', 'Share');
          onClose();
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    void chatApi
      .listConversations({ token, limit: 16 })
      .then((page) => {
        if (cancelled) {
          return;
        }
        setRecents(
          (page.items || [])
            .map(conversationTarget)
            .filter((row): row is ShareTarget => Boolean(row)),
        );
      })
      .catch(() => {
        if (!cancelled) {
          setRecents([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [onClose, postId, token]);

  useEffect(() => {
    if (!visible || !token) {
      return undefined;
    }
    const handle = setTimeout(() => {
      setSearching(true);
      void chatApi
        .listPeople({ token, q: query.trim() || undefined, limit: 24 })
        .then((page) => setPeople((page.items || []).map(personTarget)))
        .catch(() => setPeople([]))
        .finally(() => setSearching(false));
    }, 220);
    return () => clearTimeout(handle);
  }, [query, token, visible]);

  const list = useMemo(() => {
    if (query.trim()) {
      return people;
    }
    const seen = new Set(recents.map((row) => row.peerId));
    return [...recents, ...people.filter((row) => !seen.has(row.peerId))];
  }, [people, query, recents]);

  const markShared = async () => {
    if (!postId || !token || recorded) {
      return;
    }
    setRecorded(true);
    try {
      await feedApi.sharePost(postId, token, true);
      void queryClient.invalidateQueries({ queryKey: feedKeys.all });
      void queryClient.invalidateQueries({ queryKey: reelKeys.all });
      void queryClient.invalidateQueries({ queryKey: bookmarkKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['saved-library'] });
      void queryClient.invalidateQueries({ queryKey: trashKeys.all });
      void queryClient.invalidateQueries({ queryKey: postKeys.all });
      void queryClient.invalidateQueries({ queryKey: profilePostKeys.all });
    } catch {
      setRecorded(false);
    }
  };

  const toggle = (target: ShareTarget) => {
    setSelected((prev) =>
      prev.some((row) => row.peerId === target.peerId)
        ? prev.filter((row) => row.peerId !== target.peerId)
        : [...prev, target],
    );
  };

  const shareText = buildSharedPostText(
    post,
    payload?.targets.copy || payload?.url || '',
  );

  const copyLink = async () => {
    if (!shareText) {
      return;
    }
    try {
      Clipboard.setString(shareText);
      setCopied(true);
      await markShared();
      showToast.success('Post copied', 'Caption and link are ready to paste.');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      showToast.error('Could not copy', 'Try again in a moment.');
    }
  };

  const shareToPhone = async () => {
    const url = payload?.url;
    if (!url) {
      return;
    }
    try {
      const result = await Share.share({
        message: shareText || url,
        url,
      });
      if (result.action === Share.sharedAction) {
        await markShared();
      }
    } catch {
      showToast.error('Could not open share', 'Copy the link and paste it instead.');
    }
  };

  const sendToChats = async () => {
    if (!token || !payload?.url || !selected.length || sending) {
      return;
    }
    setSending(true);
    try {
      const body = buildSharedPostText(post, payload.url);
      await Promise.all(
        selected.map(async (target) => {
          const conversationId =
            target.conversationId ||
            (
              await chatApi.createConversation({
                token,
                peerUserId: target.peerId,
              })
            ).id;
          await chatApi.sendMessage({ conversationId, body, token });
        }),
      );
      await markShared();
      showToast.success(
        'Sent in chat',
        selected.length === 1
          ? `Sent to ${selected[0]?.name || 'chat'}`
          : `Sent to ${selected.length} people`,
      );
      setSelected([]);
      onClose();
    } catch (error) {
      showErrorToast(error, 'Could not send in chat.', 'Share');
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardSheet height={0.88} onRequestClose={onClose} visible={visible}>
      <View style={styles.sheet}>
      <View style={styles.head}>
        <AppText variant="subtitle" weight="bold">
          Share this post
        </AppText>
        <AppText color="secondary" variant="caption">
          Send the post in BIGB chat, copy it, or share to another app.
        </AppText>
      </View>

      {loading || !payload ? (
        <View style={styles.loading}>
          <ActivityIndicator color={theme.colors.primary} />
          <AppText color="muted" variant="caption">
            Preparing link…
          </AppText>
        </View>
      ) : (
        <View style={styles.body}>
          {post ? (
            <View
              style={[
                styles.preview,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}>
              {resolveUploadUrl(post.media?.[0]?.thumbnail) ||
              resolveUploadUrl(post.media?.[0]?.url) ? (
                <Image
                  source={{
                    uri:
                      resolveUploadUrl(post.media?.[0]?.thumbnail) ||
                      resolveUploadUrl(post.media?.[0]?.url) ||
                      undefined,
                  }}
                  style={styles.previewPhoto}
                />
              ) : (
                <View
                  style={[
                    styles.previewFallback,
                    { backgroundColor: theme.colors.primaryMuted },
                  ]}>
                  <AppText color="brand" variant="caption" weight="bold">
                    {(post.author?.fullName || 'B').slice(0, 1)}
                  </AppText>
                </View>
              )}
              <View style={styles.previewCopy}>
                <AppText numberOfLines={1} variant="label" weight="semibold">
                  {post.author?.fullName || 'BIGB member'}
                </AppText>
                <AppText color="secondary" numberOfLines={2} variant="caption">
                  {sharedPostCaption(post)}
                </AppText>
              </View>
            </View>
          ) : null}
          <View
            style={[
              styles.search,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}>
            <Search color={theme.colors.textMuted} size={ms(16)} strokeWidth={2} />
            <TextInput
              accessibilityLabel="Search people"
              onChangeText={setQuery}
              placeholder="Search people"
              placeholderTextColor={theme.colors.textMuted}
              style={[
                styles.searchInput,
                {
                  color: theme.colors.text,
                  fontFamily: resolveFontFamily('regular'),
                },
              ]}
              value={query}
            />
          </View>

          {!query.trim() && recents.length ? (
            <View style={styles.recentBlock}>
              <AppText color="muted" variant="caption" weight="semibold">
                RECENT CHATS
              </AppText>
              <ScrollView
                horizontal
                keyboardShouldPersistTaps="handled"
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.recentRow}>
                {recents.map((item) => {
                  const active = selected.some((row) => row.peerId === item.peerId);
                  return (
                    <Pressable
                      accessibilityRole="button"
                      key={item.key}
                      onPress={() => toggle(item)}
                      style={styles.recentItem}>
                      <View
                        style={[
                          styles.recentAvatar,
                          active
                            ? { borderColor: theme.colors.primary }
                            : { borderColor: 'transparent' },
                        ]}>
                        <View
                          style={[
                            styles.recentFace,
                            { backgroundColor: theme.colors.primary },
                          ]}>
                          <AvatarFace
                            label={getUserInitials(item.name)}
                            size={ms(52)}
                            uri={resolveUploadUrl(item.photo)}
                          />
                        </View>
                        {active ? (
                          <View
                            style={[
                              styles.checkBadge,
                              { backgroundColor: theme.colors.primary },
                            ]}>
                            <Check color="#fff" size={ms(10)} strokeWidth={3} />
                          </View>
                        ) : null}
                      </View>
                      <AppText numberOfLines={1} style={styles.recentName} variant="caption">
                        {item.name.split(' ')[0]}
                      </AppText>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          <AppText color="muted" variant="caption" weight="semibold">
            {query.trim() ? 'PEOPLE' : 'SEND IN BIGB CHAT'}
          </AppText>

          <FlatList
            data={list}
            extraData={selected}
            keyExtractor={(item) => item.peerId}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <AppText color="muted" style={styles.empty} variant="caption">
                {searching ? 'Finding people…' : 'No matches. Try another name.'}
              </AppText>
            }
            renderItem={({ item }) => {
              const active = selected.some((row) => row.peerId === item.peerId);
              return (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => toggle(item)}
                  style={[
                    styles.person,
                    active ? { backgroundColor: theme.colors.primaryMuted } : null,
                  ]}>
                  <View
                    style={[
                      styles.personFace,
                      { backgroundColor: theme.colors.primary },
                    ]}>
                    <AvatarFace
                      label={getUserInitials(item.name)}
                      size={ms(40)}
                      uri={resolveUploadUrl(item.photo)}
                    />
                  </View>
                  <View style={styles.personCopy}>
                    <AppText numberOfLines={1} variant="label" weight="semibold">
                      {item.name}
                    </AppText>
                    <AppText color="muted" numberOfLines={1} variant="caption">
                      {item.username ? `@${item.username}` : 'BIGB member'}
                    </AppText>
                  </View>
                  <View
                    style={[
                      styles.tick,
                      {
                        borderColor: active ? theme.colors.primary : theme.colors.border,
                        backgroundColor: active
                          ? theme.colors.primary
                          : theme.colors.background,
                      },
                    ]}>
                    {active ? <Check color="#fff" size={ms(12)} strokeWidth={3} /> : null}
                  </View>
                </Pressable>
              );
            }}
            contentContainerStyle={styles.listContent}
            style={styles.list}
          />

          {selected.length ? (
            <Pressable
              accessibilityRole="button"
              disabled={sending}
              onPress={() => void sendToChats()}
              style={({ pressed }) => [
                styles.send,
                {
                  backgroundColor: theme.colors.primary,
                  opacity: sending || pressed ? 0.88 : 1,
                },
              ]}>
              <AppText color="inverse" variant="label" weight="bold">
                {sending
                  ? 'Sending…'
                  : selected.length === 1
                    ? `Send to ${(selected[0]?.name || 'chat').split(' ')[0]}`
                    : `Send to ${selected.length}`}
              </AppText>
            </Pressable>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => void copyLink()}
              style={({ pressed }) => [
                styles.action,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}>
              {copied ? (
                <Check color={theme.colors.primary} size={ms(18)} strokeWidth={2.2} />
              ) : (
                <Copy color={theme.colors.primary} size={ms(18)} strokeWidth={2.2} />
              )}
              <AppText variant="caption" weight="semibold">
                {copied ? 'Copied' : 'Copy post'}
              </AppText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void shareToPhone()}
              style={({ pressed }) => [
                styles.action,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}>
              <Share2 color={theme.colors.primary} size={ms(18)} strokeWidth={2.2} />
              <AppText variant="caption" weight="semibold">
                More apps
              </AppText>
            </Pressable>
          </View>
        </View>
      )}
      </View>
    </KeyboardSheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    flex: 1,
    minHeight: 0,
  },
  head: {
    gap: vs(4),
    paddingBottom: vs(12),
  },
  loading: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: vs(10),
    paddingVertical: vs(36),
  },
  body: {
    flex: 1,
    minHeight: 0,
    gap: vs(10),
  },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    padding: ms(8),
  },
  previewPhoto: {
    width: ms(52),
    height: ms(52),
    borderRadius: ms(10),
    backgroundColor: '#0D1E34',
    flexShrink: 0,
  },
  previewFallback: {
    width: ms(52),
    height: ms(52),
    borderRadius: ms(10),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  previewCopy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    paddingHorizontal: s(12),
    minHeight: ms(44),
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    fontSize: fontSize(14),
    paddingVertical: vs(8),
  },
  recentBlock: {
    gap: vs(8),
  },
  recentRow: {
    gap: s(12),
    paddingRight: s(8),
  },
  recentItem: {
    width: s(64),
    alignItems: 'center',
    gap: vs(4),
  },
  recentAvatar: {
    borderWidth: 2,
    borderRadius: ms(30),
    padding: 2,
  },
  recentFace: {
    width: ms(52),
    height: ms(52),
    borderRadius: ms(26),
    overflow: 'hidden',
  },
  personFace: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    overflow: 'hidden',
    flexShrink: 0,
  },
  checkBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: ms(16),
    height: ms(16),
    borderRadius: ms(8),
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentName: {
    maxWidth: s(64),
    textAlign: 'center',
  },
  list: {
    flex: 1,
    minHeight: vs(120),
  },
  listContent: {
    paddingBottom: vs(12),
  },
  empty: {
    textAlign: 'center',
    paddingVertical: vs(18),
  },
  person: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
    paddingVertical: vs(8),
    paddingHorizontal: s(6),
    borderRadius: ms(14),
    minHeight: ms(52),
  },
  personCopy: {
    flex: 1,
    minWidth: 0,
  },
  tick: {
    width: ms(22),
    height: ms(22),
    borderRadius: ms(11),
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  send: {
    minHeight: ms(46),
    borderRadius: ms(14),
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    paddingTop: vs(2),
  },
  action: {
    flexGrow: 1,
    flexBasis: s(140),
    minHeight: ms(46),
    borderRadius: ms(14),
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: s(8),
    paddingHorizontal: s(10),
  },
});
