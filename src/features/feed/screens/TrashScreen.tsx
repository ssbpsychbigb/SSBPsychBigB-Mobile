/**
 * Soft-deleted posts — restore within 30 days (same as web `/trash`).
 */

import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Trash2 } from 'lucide-react-native';

import { useOpenAuth } from '@/features/auth/hooks/useOpenAuth';
import { useAuthStore } from '@/features/auth/store/auth.store';
import {
  useRestorePostMutation,
  useTrashQuery,
} from '@/features/feed/hooks/usePostQueries';
import { formatPostTime } from '@/features/feed/lib/to-feed-card-post';
import { resolveUploadUrl } from '@/shared/lib/resolve-upload-url';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Button, SocialStackChrome, Spinner, usePullToRefresh } from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

const RECOVERY_DAYS = 30;

function daysLeft(deletedAt?: string | null, recoveryDays = RECOVERY_DAYS): number {
  if (!deletedAt) {
    return recoveryDays;
  }
  const end = new Date(deletedAt).getTime() + recoveryDays * 24 * 60 * 60 * 1000;
  const left = Math.ceil((end - Date.now()) / (24 * 60 * 60 * 1000));
  return Math.max(0, left);
}

/**
 * You → Trash. Restore republishes the post to the feed.
 */
export function TrashScreen() {
  const theme = useTheme();
  const token = useAuthStore((state) => state.accessToken);
  const openRegister = useOpenAuth('Register');
  const openLogin = useOpenAuth('Login');

  if (!token) {
    return (
      <SocialStackChrome subtitle="Recover deleted posts" title="Trash">
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
            },
          ]}>
          <View style={[styles.icon, { backgroundColor: theme.colors.primaryMuted }]}>
            <Trash2 color={theme.colors.primary} size={ms(28)} />
          </View>
          <AppText style={styles.center} variant="subtitle" weight="bold">
            Sign in to see trash
          </AppText>
          <AppText color="secondary" style={styles.center} variant="body">
            Deleted posts stay here for 30 days so you can restore them.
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

  return <TrashLibrary token={token} />;
}

function TrashLibrary({ token }: { token: string }) {
  const theme = useTheme();
  const trashQuery = useTrashQuery(token);
  const restoreMutation = useRestorePostMutation(token);
  const items = useMemo(
    () => trashQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [trashQuery.data],
  );
  const recoveryDays =
    trashQuery.data?.pages[0]?.recoveryDays ?? RECOVERY_DAYS;
  const refreshControl = usePullToRefresh(() => trashQuery.refetch());

  const restore = async (postId: string) => {
    try {
      await restoreMutation.mutateAsync(postId);
      showToast.success('Post restored', 'It is back on your feed.');
    } catch (error) {
      showErrorToast(error, 'Could not restore this post.', 'Trash');
    }
  };

  return (
    <SocialStackChrome
      onNearEnd={() => {
        if (trashQuery.hasNextPage && !trashQuery.isFetchingNextPage) {
          void trashQuery.fetchNextPage();
        }
      }}
      refreshControl={refreshControl}
      subtitle={`Recover within ${recoveryDays} days`}
      title="Trash">
      {trashQuery.isPending ? <Spinner /> : null}

      {trashQuery.isError ? (
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
            },
          ]}>
          <AppText style={styles.center} variant="label">
            Could not load trash
          </AppText>
          <Button fullWidth onPress={() => void trashQuery.refetch()} variant="secondary">
            Try again
          </Button>
        </View>
      ) : null}

      {!trashQuery.isPending && !trashQuery.isError && items.length === 0 ? (
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
            },
          ]}>
          <View style={[styles.icon, { backgroundColor: theme.colors.primaryMuted }]}>
            <Trash2 color={theme.colors.primary} size={ms(28)} />
          </View>
          <AppText style={styles.center} variant="subtitle" weight="bold">
            Trash is empty
          </AppText>
          <AppText color="secondary" style={styles.center} variant="body">
            When you delete a post, it lands here for {recoveryDays} days.
          </AppText>
        </View>
      ) : null}

      {items.map((post) => {
        const left =
          post.recoveryDaysLeft ?? daysLeft(post.deletedAt, recoveryDays);
        const thumb =
          resolveUploadUrl(post.media?.[0]?.thumbnail) ||
          resolveUploadUrl(post.media?.[0]?.url);
        const snippet = (post.content || '').trim() || '(Media post)';
        return (
          <View
            key={post.id}
            style={[
              styles.row,
              {
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
              },
            ]}>
            <View style={styles.rowCopy}>
              <AppText numberOfLines={2} variant="body" weight="semibold">
                {snippet}
              </AppText>
              <AppText color="muted" variant="caption">
                {post.type || 'post'}
                {post.deletedAt ? ` · Deleted ${formatPostTime(post.deletedAt)}` : ''}
                {` · ${left}d left`}
              </AppText>
              {thumb ? (
                <AppText color="muted" variant="caption">
                  Has media
                </AppText>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              disabled={restoreMutation.isPending || left <= 0}
              onPress={() => void restore(post.id)}
              style={[
                styles.restore,
                {
                  backgroundColor:
                    left <= 0 ? theme.colors.surface : theme.colors.primary,
                  opacity: restoreMutation.isPending ? 0.7 : 1,
                },
              ]}>
              <AppText color="inverse" variant="caption" weight="bold">
                {left <= 0 ? 'Expired' : 'Restore'}
              </AppText>
            </Pressable>
          </View>
        );
      })}

      {trashQuery.isFetchingNextPage ? <Spinner /> : null}
    </SocialStackChrome>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: ms(20),
    padding: ms(20),
    alignItems: 'center',
    gap: ms(10),
  },
  icon: {
    width: ms(64),
    height: ms(64),
    borderRadius: ms(32),
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  row: {
    borderWidth: 1,
    borderRadius: ms(16),
    padding: ms(14),
    marginBottom: vs(10),
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(12),
  },
  rowCopy: {
    flex: 1,
    gap: vs(4),
  },
  restore: {
    paddingHorizontal: s(14),
    height: ms(36),
    borderRadius: ms(18),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
