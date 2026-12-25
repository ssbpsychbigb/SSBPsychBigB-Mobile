/**
 * Saved post drafts — open in the composer, delete, or publish.
 */

import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FileEdit, Trash2 } from 'lucide-react-native';

import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import { useOpenAuth } from '@/features/auth/hooks/useOpenAuth';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { feedApi } from '@/features/feed/api/feed.api';
import {
  FeedComposeSheet,
  type FeedComposeInput,
} from '@/features/feed/components/FeedComposeSheet';
import { feedKeys } from '@/features/feed/hooks/useFeedQueries';
import { draftKeys, usePostDrafts } from '@/features/feed/hooks/usePostDrafts';
import { payloadFromCompose } from '@/features/feed/lib/compose-post-payload';
import { formatPostTime } from '@/features/feed/lib/to-feed-card-post';
import { resolveComposeMedia } from '@/features/feed/lib/upload-post-image';
import type { FeedPost } from '@/features/feed/types/feed.types';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import {
  AppText,
  Button,
  ConfirmModal,
  SocialStackChrome,
  Spinner,
  usePullToRefresh,
} from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

function draftTypeLabel(draft: FeedPost): string {
  if (draft.type === 'poll') return 'Poll';
  if (draft.type === 'question') return 'Question';
  if (draft.type === 'achievement') return 'Achievement';
  if (draft.type === 'image') return 'Photo';
  return 'Text';
}

export function DraftsScreen() {
  const theme = useTheme();
  const goRoot = useRootNavigate();
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.accessToken);
  const openLogin = useOpenAuth('Login');
  const openRegister = useOpenAuth('Register');
  const drafts = usePostDrafts(token, Boolean(token));
  const items = drafts.draftsQuery.data?.items ?? [];
  const [editing, setEditing] = useState<FeedPost | null>(null);
  const [pendingDelete, setPendingDelete] = useState<FeedPost | null>(null);
  const refreshControl = usePullToRefresh(() => drafts.draftsQuery.refetch());

  const publish = useMutation({
    mutationFn: async (input: FeedComposeInput) => {
      if (!token) {
        throw new Error('Not signed in');
      }
      const media = await resolveComposeMedia(input.media ?? [], token);
      const post = await feedApi.createPost(payloadFromCompose(input, media), token);
      if (input.draftId) {
        await feedApi.deletePost(input.draftId, token).catch(() => undefined);
      }
      return post;
    },
    onSuccess: (_post, input) => {
      setEditing(null);
      void queryClient.invalidateQueries({ queryKey: draftKeys.all });
      void queryClient.invalidateQueries({ queryKey: feedKeys.all });
      if (input.draftId) {
        showToast.success('Posted', 'Your draft is live on the feed.');
      }
    },
    onError: (error) => {
      showErrorToast(error, 'Could not publish this post.', 'Drafts');
    },
  });

  if (!token) {
    return (
      <SocialStackChrome subtitle="Sign in to see unpublished posts" title="Drafts">
        <View style={styles.guest}>
          <AppText variant="subtitle" weight="bold">
            Drafts stay private
          </AppText>
          <AppText color="secondary" variant="caption">
            Save a post as a draft after you join. You can finish and publish it from here.
          </AppText>
          <Button fullWidth onPress={openRegister}>
            Join BIGB
          </Button>
          <Button fullWidth onPress={openLogin} variant="secondary">
            Log in
          </Button>
        </View>
      </SocialStackChrome>
    );
  }

  return (
    <>
      <SocialStackChrome
        refreshControl={refreshControl}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            hitSlop={ms(8)}
            onPress={() => goRoot('Trash')}>
            <AppText color="brand" variant="caption" weight="semibold">
              Trash
            </AppText>
          </Pressable>
        }
        subtitle="Continue posts you have not published yet"
        title="Drafts">
        <View style={styles.body}>
          {drafts.draftsQuery.isPending ? <Spinner /> : null}

          {drafts.draftsQuery.isError ? (
            <View
              style={[
                styles.empty,
                { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
              ]}>
              <AppText variant="label" weight="semibold">
                Could not load drafts
              </AppText>
              <Pressable onPress={() => void drafts.draftsQuery.refetch()}>
                <AppText color="brand" variant="caption" weight="semibold">
                  Retry
                </AppText>
              </Pressable>
            </View>
          ) : null}

          {!drafts.draftsQuery.isPending &&
          !drafts.draftsQuery.isError &&
          items.length === 0 ? (
            <View
              style={[
                styles.empty,
                { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
              ]}>
              <FileEdit color={theme.colors.textMuted} size={ms(28)} strokeWidth={1.8} />
              <AppText variant="label" weight="semibold">
                No drafts yet
              </AppText>
              <AppText color="secondary" style={styles.emptyCopy} variant="caption">
                Start a post on Feed, then save it as a draft.
              </AppText>
            </View>
          ) : null}

          {items.map((draft) => (
            <View
              key={draft.id}
              style={[
                styles.card,
                {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                },
              ]}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setEditing(draft)}
                style={styles.cardMain}>
                <View style={styles.meta}>
                  <View style={[styles.pill, { backgroundColor: theme.colors.primaryMuted }]}>
                    <AppText color="brand" variant="caption" weight="semibold">
                      Draft
                    </AppText>
                  </View>
                  <AppText color="muted" variant="caption">
                    {draftTypeLabel(draft)} · {formatPostTime(draft.createdAt)}
                  </AppText>
                </View>
                <AppText numberOfLines={2} variant="body">
                  {draft.content || '(No content)'}
                </AppText>
              </Pressable>
              <View style={styles.actions}>
                <Pressable
                  accessibilityLabel="Edit draft"
                  accessibilityRole="button"
                  onPress={() => setEditing(draft)}
                  style={styles.iconBtn}>
                  <FileEdit color={theme.colors.primary} size={ms(18)} strokeWidth={2} />
                </Pressable>
                <Pressable
                  accessibilityLabel="Delete draft"
                  accessibilityRole="button"
                  onPress={() => setPendingDelete(draft)}
                  style={styles.iconBtn}>
                  <Trash2 color={theme.colors.danger} size={ms(18)} strokeWidth={2} />
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      </SocialStackChrome>

      <FeedComposeSheet
        busy={publish.isPending}
        enableDrafts
        heading="Edit draft"
        initialDraft={editing}
        onClose={() => setEditing(null)}
        onSubmit={(input) => {
          if (!publish.isPending) {
            publish.mutate(input);
          }
        }}
        visible={Boolean(editing)}
      />

      <ConfirmModal
        confirmLabel="Delete"
        isLoading={drafts.deleteDraft.isPending}
        message="This draft will be permanently removed."
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (!pendingDelete) {
            return;
          }
          drafts.deleteDraft.mutate(pendingDelete.id, {
            onSuccess: () => {
              setPendingDelete(null);
              showToast.success('Draft deleted');
            },
            onError: (error) =>
              showErrorToast(error, 'Could not delete this draft.', 'Drafts'),
          });
        }}
        title="Delete this draft?"
        tone="danger"
        visible={Boolean(pendingDelete)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingBottom: vs(12),
    gap: vs(10),
  },
  guest: {
    gap: vs(12),
    paddingBottom: vs(12),
  },
  empty: {
    alignItems: 'center',
    gap: vs(8),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(16),
    paddingVertical: vs(28),
  },
  emptyCopy: {
    textAlign: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(8),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(12),
  },
  cardMain: {
    flex: 1,
    minWidth: 0,
    gap: vs(6),
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: ms(8),
  },
  pill: {
    borderRadius: ms(8),
    paddingHorizontal: s(6),
    paddingVertical: vs(2),
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    width: ms(36),
    height: ms(36),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
