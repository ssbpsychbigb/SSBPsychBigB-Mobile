/**
 * Profile highlights row — permanent story collections.
 */

import { useState } from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react-native';

import { dayBriefApi } from '@/features/feed/api/feed.api';
import { DayBriefViewer } from '@/features/feed/components/DayBriefViewer';
import { highlightToTray } from '@/features/feed/lib/highlight-tray';
import type { DayBriefHighlight } from '@/features/feed/types/feed.types';
import { fontSize, lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { useKeyboardOverlap } from '@/shared/lib/use-keyboard-overlap';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { useTheme } from '@/shared/theme';
import { AppText, AvatarInitials } from '@/shared/ui';
import { showToast } from '@/shared/ui/toast';

export type DayBriefHighlightsStripProps = {
  userId: string;
  token?: string | null;
  isSelf?: boolean;
  authorName?: string;
  authorUsername?: string;
  avatarUrl?: string | null;
};

/**
 * Circular highlight covers under the profile actions.
 */
export function DayBriefHighlightsStrip({
  userId,
  token,
  isSelf,
  authorName,
  authorUsername,
  avatarUrl,
}: DayBriefHighlightsStripProps) {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [active, setActive] = useState<DayBriefHighlight | null>(null);
  const [playing, setPlaying] = useState<DayBriefHighlight | null>(null);
  const [rename, setRename] = useState('');
  const keyboardOverlap = useKeyboardOverlap(createOpen || Boolean(active));

  const query = useQuery({
    queryKey: ['day-brief-highlights', userId],
    enabled: Boolean(userId),
    queryFn: () => dayBriefApi.listHighlights(userId, token),
  });

  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: ['day-brief-highlights', userId],
    });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!token) {
        throw new Error('Not signed in');
      }
      return dayBriefApi.createHighlight(token, {
        title: title.trim() || 'Highlight',
      });
    },
    onSuccess: async () => {
      setCreateOpen(false);
      setTitle('');
      await refresh();
      showToast.success(
        'Highlight created',
        'Open a live story and tap Save to add it here.',
      );
    },
    onError: () => {
      showToast.error('Could not create highlight', 'Try again in a moment.');
    },
  });

  const renameMutation = useMutation({
    mutationFn: async () => {
      if (!token || !active) {
        throw new Error('Not signed in');
      }
      return dayBriefApi.updateHighlight(token, active.id, {
        title: rename.trim() || active.title,
      });
    },
    onSuccess: async (updated) => {
      setActive(updated);
      await refresh();
      showToast.success('Highlight renamed', updated.title);
    },
    onError: () => {
      showToast.error('Could not rename highlight', 'Try again in a moment.');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!token || !active) {
        throw new Error('Not signed in');
      }
      return dayBriefApi.removeHighlight(token, active.id);
    },
    onSuccess: async () => {
      setActive(null);
      setPlaying(null);
      await refresh();
      showToast.success('Highlight deleted', 'Removed from your profile.');
    },
    onError: () => {
      showToast.error('Could not delete highlight', 'Try again in a moment.');
    },
  });

  const removeItemMutation = useMutation({
    mutationFn: async (itemId: string) => {
      if (!token || !active) {
        throw new Error('Not signed in');
      }
      return dayBriefApi.removeHighlightItem(token, active.id, itemId);
    },
    onSuccess: async (updated) => {
      setActive(updated.itemCount ? updated : null);
      await refresh();
    },
    onError: () => {
      showToast.error('Could not remove story', 'Try again in a moment.');
    },
  });

  const items = query.data?.items || [];
  if (!items.length && !isSelf) {
    return null;
  }

  const playTray = playing
    ? highlightToTray({
        highlight: playing,
        authorId: userId,
        name: authorName || 'Highlight',
        username: authorUsername,
        avatarUrl,
        isSelf: Boolean(isSelf),
      })
    : null;

  return (
    <View style={styles.shell}>
      <ScrollView
        contentContainerStyle={styles.row}
        horizontal
        showsHorizontalScrollIndicator={false}>
        {isSelf ? (
          <Pressable
            onPress={() => setCreateOpen(true)}
            style={styles.item}>
            <View
              style={[
                styles.ring,
                {
                  borderColor: theme.colors.border,
                  borderStyle: 'dashed',
                  backgroundColor: theme.colors.surface,
                },
              ]}>
              <Plus color={theme.colors.primary} size={ms(22)} strokeWidth={2.4} />
            </View>
            <AppText color="brand" numberOfLines={2} style={styles.label} variant="caption">
              New highlight
            </AppText>
          </Pressable>
        ) : null}

        {items.map((highlight) => {
          const cover = resolveUploadUrl(highlight.coverUrl);
          return (
            <Pressable
              key={highlight.id}
              onLongPress={() => {
                if (!isSelf) {
                  return;
                }
                setRename(highlight.title);
                setActive(highlight);
              }}
              onPress={() => {
                if ((highlight.items || []).length) {
                  setPlaying(highlight);
                  return;
                }
                setRename(highlight.title);
                setActive(highlight);
              }}
              style={styles.item}>
              <View
                style={[
                  styles.ring,
                  {
                    borderColor: theme.colors.border,
                    backgroundColor: theme.colors.primaryMuted,
                  },
                ]}>
                {cover ? (
                  <Image source={{ uri: cover }} style={styles.cover} />
                ) : (
                  <AvatarInitials
                    label={highlight.title.slice(0, 1).toUpperCase()}
                    size={s(64)}
                    tone="brand"
                  />
                )}
              </View>
              <AppText numberOfLines={1} style={styles.label} variant="caption">
                {highlight.title}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <Modal
        animationType="fade"
        onRequestClose={() => setCreateOpen(false)}
        transparent
        visible={createOpen}>
        <Pressable style={styles.modalBackdrop} onPress={() => setCreateOpen(false)} />
        <View
          style={[
            styles.modalCard,
            {
              backgroundColor: theme.colors.background,
              marginBottom: Platform.OS === 'android' ? keyboardOverlap : 0,
            },
          ]}>
          <AppText variant="label" weight="bold">
            New highlight
          </AppText>
          <TextInput
            onChangeText={setTitle}
            placeholder="Title"
            placeholderTextColor={theme.colors.textMuted}
            style={[
              styles.titleInput,
              {
                color: theme.colors.text,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface,
              },
            ]}
            value={title}
          />
          <Pressable
            disabled={createMutation.isPending}
            onPress={() => createMutation.mutate()}
            style={[styles.createBtn, { backgroundColor: theme.colors.primary }]}>
            <AppText color="inverse" weight="semibold">
              Create
            </AppText>
          </Pressable>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        onRequestClose={() => setActive(null)}
        transparent
        visible={Boolean(active)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setActive(null)} />
        <View
          style={[
            styles.modalCard,
            {
              backgroundColor: theme.colors.background,
              marginBottom: Platform.OS === 'android' ? keyboardOverlap : 0,
            },
          ]}>
          <AppText variant="label" weight="bold">
            {active?.title}
          </AppText>
          <AppText color="muted" variant="caption">
            {active?.itemCount || 0} saved{' '}
            {(active?.itemCount || 0) === 1 ? 'story' : 'stories'}
          </AppText>
          {isSelf ? (
            <>
              <TextInput
                onChangeText={setRename}
                placeholder="Rename highlight"
                placeholderTextColor={theme.colors.textMuted}
                style={[
                  styles.titleInput,
                  {
                    color: theme.colors.text,
                    borderColor: theme.colors.border,
                    backgroundColor: theme.colors.surface,
                  },
                ]}
                value={rename}
              />
              <Pressable
                disabled={renameMutation.isPending}
                onPress={() => renameMutation.mutate()}
                style={[styles.createBtn, { backgroundColor: theme.colors.primary }]}>
                <AppText color="inverse" weight="semibold">
                  Save name
                </AppText>
              </Pressable>
              {(active?.items || []).map((item) => (
                <View key={item.id} style={styles.manageRow}>
                  <AppText numberOfLines={1} style={styles.manageCopy} variant="caption">
                    {item.caption || item.overlayText || 'Saved story'}
                  </AppText>
                  <Pressable
                    disabled={removeItemMutation.isPending}
                    onPress={() => removeItemMutation.mutate(item.id)}>
                    <AppText color="brand" variant="caption" weight="semibold">
                      Remove
                    </AppText>
                  </Pressable>
                </View>
              ))}
              <Pressable
                disabled={deleteMutation.isPending}
                onPress={() => deleteMutation.mutate()}
                style={[styles.createBtn, { backgroundColor: theme.colors.surface }]}>
                <AppText color="brand" weight="semibold">
                  Delete highlight
                </AppText>
              </Pressable>
            </>
          ) : (
            <AppText color="secondary" style={styles.hint} variant="caption">
              Tap a highlight cover to play the saved stories.
            </AppText>
          )}
          <Pressable
            onPress={() => setActive(null)}
            style={[styles.createBtn, { backgroundColor: theme.colors.primary }]}>
            <AppText color="inverse" weight="semibold">
              Close
            </AppText>
          </Pressable>
        </View>
      </Modal>

      {playTray && playTray.items.length ? (
        <DayBriefViewer
          onClose={() => setPlaying(null)}
          startBriefId={playTray.items[0]?.id || null}
          trays={[playTray]}
          visible
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    marginTop: vs(12),
    marginBottom: vs(4),
  },
  row: {
    paddingHorizontal: s(16),
    gap: s(12),
  },
  item: {
    width: s(88),
    alignItems: 'center',
  },
  ring: {
    width: s(64),
    height: s(64),
    borderRadius: s(32),
    borderWidth: ms(1.5),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  label: {
    marginTop: vs(6),
    width: '100%',
    textAlign: 'center',
    fontSize: fontSize(11),
    lineHeight: lineHeight(11, 1.2),
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalCard: {
    marginTop: '28%',
    marginHorizontal: s(24),
    borderRadius: ms(16),
    padding: s(16),
    gap: vs(10),
    maxHeight: '68%',
  },
  titleInput: {
    borderWidth: 1,
    borderRadius: ms(12),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    fontSize: fontSize(15),
  },
  createBtn: {
    borderRadius: ms(12),
    alignItems: 'center',
    paddingVertical: vs(12),
  },
  hint: {
    marginTop: vs(2),
  },
  manageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(8),
  },
  manageCopy: {
    flex: 1,
    minWidth: 0,
  },
});
