/**
 * Club analytics tiles for owners and moderators.
 */

import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar,
  FileQuestion,
  FolderOpen,
  Megaphone,
  MessageSquare,
  UserPlus,
  Users,
} from 'lucide-react-native';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { communityApi } from '@/features/community/api/community.api';
import type { Community } from '@/features/community/types/community.types';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Spinner } from '@/shared/ui';

type Props = {
  community: Community;
};

/**
 * Uses GET /communities/:slug/analytics.
 */
export function ClubAnalyticsPane({ community }: Props) {
  const theme = useTheme();
  const token = useAuthStore((state) => state.accessToken);
  const query = useQuery({
    queryKey: ['communities', 'analytics', community.slug, token],
    enabled: Boolean(token && community.canModerate),
    queryFn: () => communityApi.analytics(community.slug, token as string),
  });
  const data = query.data;

  if (query.isLoading) {
    return <Spinner label="Loading analytics" />;
  }
  if (query.isError || !data) {
    return (
      <AppText color="danger" variant="caption">
        {(query.error as Error)?.message || 'Could not load analytics.'}
      </AppText>
    );
  }

  const tiles = [
    { label: 'Members', value: data.memberCount, hint: 'In this club', Icon: Users },
    { label: 'New in 7 days', value: data.newMembers7d, hint: 'Joined this week', Icon: UserPlus },
    { label: 'Posts in 7 days', value: data.posts7d, hint: 'Published this week', Icon: MessageSquare },
    { label: 'Posts in 30 days', value: data.posts30d, hint: 'Last 30 days', Icon: MessageSquare },
    { label: 'Questions', value: data.questionsTotal, hint: 'All-time Q&A', Icon: FileQuestion },
    { label: 'Announcements', value: data.announcementsTotal, hint: 'All-time', Icon: Megaphone },
    { label: 'Resources', value: data.resourcesTotal, hint: 'Library items', Icon: FolderOpen },
    {
      label: 'Upcoming events',
      value: data.upcomingEvents,
      hint: `${data.upcomingGoing} going`,
      Icon: Calendar,
    },
  ];

  return (
    <View style={styles.root}>
      <AppText variant="label" weight="bold">
        Club pulse
      </AppText>
      <AppText color="secondary" variant="caption">
        Members, posts, questions, and upcoming events for moderators.
      </AppText>
      <View style={styles.grid}>
        {tiles.map((tile) => (
          <View
            key={tile.label}
            style={[
              styles.tile,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
            ]}>
            <tile.Icon color={theme.colors.primary} size={ms(16)} />
            <AppText color="muted" variant="caption" weight="semibold">
              {tile.label}
            </AppText>
            <AppText variant="title" weight="bold">
              {tile.value}
            </AppText>
            <AppText color="secondary" numberOfLines={1} variant="caption">
              {tile.hint}
            </AppText>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: vs(8),
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
  },
  tile: {
    width: '47%',
    flexGrow: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    padding: s(12),
    gap: vs(3),
  },
});
