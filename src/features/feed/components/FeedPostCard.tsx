/**
 * Feed post card — professional community layout (LinkedIn density + IG media).
 */

import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import {
  Award,
  BadgeCheck,
  Bookmark,
  CheckCircle2,
  Globe,
  Heart,
  HelpCircle,
  MessageCircle,
  MoreVertical,
  Play,
  Repeat2,
  Send,
  Users,
} from 'lucide-react-native';

import { JoinToContinueSheet } from '@/features/auth/components/JoinToContinueSheet';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { feedApi } from '@/features/feed/api/feed.api';
import { FeedMediaCarousel } from '@/features/feed/components/FeedMediaCarousel';
import { FeedMediaViewer } from '@/features/feed/components/FeedMediaViewer';
import { FeedPollBlock } from '@/features/feed/components/FeedPollBlock';
import {
  FeedReshareBanner,
  FeedReshareBlock,
} from '@/features/feed/components/FeedReshareBlock';
import { FeedReshareSheet } from '@/features/feed/components/FeedReshareSheet';
import type { FeedPreviewPost } from '@/features/feed/data/feed-preview';
import { invalidatePostSurfaces } from '@/features/feed/hooks/usePostCardActions';
import {
  ACHIEVEMENT_KIND_LABELS,
  achievementTone,
  formatAchievementDate,
} from '@/features/feed/lib/feed-post-meta';
import type { FeedPoll } from '@/features/feed/types/feed.types';
import { fontSize, lineHeight, ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, AvatarFace } from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

const ROLE_LABEL: Record<FeedPreviewPost['author']['role'], string> = {
  aspirant: 'Aspirant',
  educator: 'Educator',
  defence_officer: 'Officer',
  institute: 'Institute',
};

export type FeedPostCardProps = {
  post: FeedPreviewPost;
  saved: boolean;
  liked: boolean;
  onReact: () => void;
  onComment: () => void;
  onShare: () => void;
  onSave: () => void;
  onFollow: () => void;
  onMenu: () => void;
  onAuthorPress?: () => void;
  /** Opens hashtag discovery when a #tag chip is tapped. */
  onHashtagPress?: (tag: string) => void;
  /** Opens the single-post screen when the body is tapped. */
  onOpen?: () => void;
  /** Replaces the default image block (e.g. a video player or reel tile). */
  mediaSlot?: ReactNode;
  /** Club preview: return false to stop vote / reshare. */
  onInteractGuard?: () => boolean;
};

/**
 * Single timeline card with media, caption collapse, and four actions.
 */
export function FeedPostCard({
  post,
  saved,
  liked,
  onReact,
  onComment,
  onShare,
  onSave,
  onFollow,
  onMenu,
  onAuthorPress,
  onHashtagPress,
  onOpen,
  mediaSlot,
  onInteractGuard,
}: FeedPostCardProps) {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const token = useAuthStore((state) => state.accessToken);
  const [expanded, setExpanded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [photoOpen, setPhotoOpen] = useState<number | null>(null);
  const [videoOpen, setVideoOpen] = useState(false);
  const [poll, setPoll] = useState<FeedPoll | null>(post.poll ?? null);
  const [votedOptionId, setVotedOptionId] = useState<string | null>(post.pollOptionId ?? null);
  const [voteBusy, setVoteBusy] = useState(false);
  const [reshareOpen, setReshareOpen] = useState(false);
  const [reshareBusy, setReshareBusy] = useState(false);
  const [joinOpen, setJoinOpen] = useState(false);
  const [joinCopy, setJoinCopy] = useState({
    title: 'Join to take part',
    message: 'Sign in to vote, reshare, and keep up with this post.',
  });
  const photos = post.imageUris?.length ? post.imageUris : post.imageUri ? [post.imageUri] : [];
  const longBody = post.body.length > 140;
  const shown = expanded || !longBody ? post.body : `${post.body.slice(0, 132).trim()}…`;
  const isQuestion = post.type === 'question' || Boolean(post.question);
  const isAskMentor = Boolean(isQuestion && post.question?.isAskMentor);
  const answered = Boolean(post.question?.acceptedAnswerId);
  const achievement = post.achievement;
  const tone = achievement ? achievementTone(achievement.kind) : 'brand';
  const toneColor =
    tone === 'success'
      ? theme.colors.success
      : tone === 'warning'
        ? theme.colors.warning
        : theme.colors.primary;
  const toneBg =
    tone === 'success'
      ? theme.mode === 'dark'
        ? 'rgba(34, 197, 94, 0.16)'
        : '#ECFDF3'
      : tone === 'warning'
        ? theme.mode === 'dark'
          ? 'rgba(245, 158, 11, 0.16)'
          : '#FFF7ED'
        : theme.colors.primaryMuted;

  useEffect(() => {
    setPoll(post.poll ?? null);
    setVotedOptionId(post.pollOptionId ?? null);
  }, [post.id, post.poll, post.pollOptionId]);

  const requireMember = (title: string, message: string) => {
    if (onInteractGuard && !onInteractGuard()) {
      return false;
    }
    if (token) {
      return true;
    }
    setJoinCopy({ title, message });
    setJoinOpen(true);
    return false;
  };

  const vote = async (optionId: string) => {
    if (!requireMember('Join to vote', 'Sign in to vote on this poll.') || voteBusy) {
      return;
    }
    setVoteBusy(true);
    try {
      const result = await feedApi.votePostPoll(post.id, optionId, token as string);
      setVotedOptionId(result.optionId);
      setPoll({
        ...result.poll,
        totalVotes:
          result.poll.totalVotes ??
          result.poll.options.reduce((sum, option) => sum + (option.votes || 0), 0),
      });
      invalidatePostSurfaces(queryClient);
    } catch (error) {
      showErrorToast(error, 'Could not record this vote.', 'Poll');
    } finally {
      setVoteBusy(false);
    }
  };

  const submitReshare = async (caption: string) => {
    if (!token || reshareBusy) {
      return;
    }
    setReshareBusy(true);
    try {
      await feedApi.resharePost(post.id, token, caption);
      setReshareOpen(false);
      invalidatePostSurfaces(queryClient);
      showToast.success('Reshared', 'This post is now on your feed.');
    } catch (error) {
      showErrorToast(error, 'Could not reshare this post.', 'Reshare');
    } finally {
      setReshareBusy(false);
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
        },
      ]}>
      {achievement ? (
        <View style={[styles.achieveBanner, { backgroundColor: toneBg }]}>
          <Award color={toneColor} size={ms(15)} strokeWidth={2.2} />
            <AppText
            numberOfLines={3}
            style={[styles.achieveText, { color: toneColor }]}
            variant="caption"
            weight="semibold">
            {ACHIEVEMENT_KIND_LABELS[achievement.kind]}
            {achievement.board ? ` · ${achievement.board}` : ''}
            {formatAchievementDate(achievement.date)
              ? ` · ${formatAchievementDate(achievement.date)}`
              : ''}
          </AppText>
          {achievement.kind === 'recommended' && achievement.verificationStatus === 'verified' ? (
            <View style={[styles.verifyPill, { backgroundColor: theme.colors.success }]}>
              <AppText color="inverse" variant="caption" weight="semibold">
                Verified
              </AppText>
            </View>
          ) : null}
          {achievement.kind === 'recommended' && achievement.verificationStatus === 'pending' ? (
            <View style={[styles.verifyPill, { backgroundColor: theme.colors.warning }]}>
              <AppText color="inverse" variant="caption" weight="semibold">
                Pending
              </AppText>
            </View>
          ) : null}
        </View>
      ) : null}

      <View style={styles.header}>
        <Pressable
          accessibilityLabel={`${post.author.name} profile`}
          accessibilityRole="link"
          disabled={!onAuthorPress}
          onPress={onAuthorPress}
          style={styles.identityHit}>
          <View
            style={[styles.avatar, { backgroundColor: post.author.avatarColor }]}>
            <AvatarFace
              label={post.author.initials}
              size={ms(40)}
              uri={post.author.avatarUri}
            />
          </View>

          <View style={styles.identity}>
            <View style={styles.nameRow}>
              <AppText numberOfLines={1} style={styles.name} variant="label">
                {post.author.name}
              </AppText>
            {post.author.verified ? (
              <View style={styles.verified}>
                <BadgeCheck
                  color={theme.colors.primary}
                  size={ms(14)}
                  strokeWidth={2.2}
                />
              </View>
            ) : null}
          </View>
          <View style={styles.meta}>
            <AppText color="muted" numberOfLines={1} style={styles.metaText} variant="caption">
              {ROLE_LABEL[post.author.role]} · {post.createdLabel}
            </AppText>
            <View
              style={[styles.metaDot, { backgroundColor: theme.colors.textMuted }]}
            />
            <View style={styles.metaIcon}>
              {post.visibility === 'public' ? (
                <Globe
                  color={theme.colors.textMuted}
                  size={ms(12)}
                  strokeWidth={2.2}
                />
              ) : (
                <Users
                  color={theme.colors.textMuted}
                  size={ms(12)}
                  strokeWidth={2.2}
                />
              )}
            </View>
          </View>
        </View>
        </Pressable>

        <View style={styles.headerActions}>
          {!post.isOwn ? (
            <Pressable
              accessibilityLabel={post.followingAuthor ? 'Unfollow' : 'Follow'}
              accessibilityRole="button"
              hitSlop={ms(6)}
              onPress={onFollow}
              style={[
                styles.follow,
                {
                  borderColor: theme.colors.primary,
                  backgroundColor: post.followingAuthor
                    ? theme.colors.primary
                    : 'transparent',
                },
              ]}>
              <AppText
                color={post.followingAuthor ? 'inverse' : 'brand'}
                style={styles.followLabel}
                variant="caption"
                weight="semibold">
                {post.followingAuthor ? 'Following' : 'Follow'}
              </AppText>
            </Pressable>
          ) : null}
          <Pressable
            accessibilityLabel="More"
            accessibilityRole="button"
            hitSlop={ms(8)}
            onPress={onMenu}
            style={styles.moreBtn}>
            <MoreVertical color={theme.colors.textMuted} size={ms(18)} strokeWidth={2} />
          </Pressable>
        </View>
      </View>

      {post.reshareFrom ? (
        <FeedReshareBanner name={post.reshareFrom.authorName || 'a member'} />
      ) : null}

      {isQuestion ? (
        <View style={styles.badgeRow}>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: answered
                  ? theme.mode === 'dark'
                    ? 'rgba(34, 197, 94, 0.16)'
                    : '#ECFDF3'
                  : isAskMentor
                    ? theme.colors.primaryMuted
                    : theme.colors.surface,
              },
            ]}>
            {answered ? (
              <CheckCircle2 color={theme.colors.success} size={ms(12)} strokeWidth={2.3} />
            ) : (
              <HelpCircle
                color={isAskMentor ? theme.colors.primary : theme.colors.textMuted}
                size={ms(12)}
                strokeWidth={2.3}
              />
            )}
            <AppText
              color={answered ? 'brand' : isAskMentor ? 'brand' : 'muted'}
              variant="caption"
              weight="semibold">
              {answered ? 'Answered' : isAskMentor ? 'Ask Mentor' : 'Question'}
            </AppText>
          </View>
        </View>
      ) : null}

      {shown ? (
        <Pressable accessibilityRole={onOpen ? 'link' : undefined} disabled={!onOpen} onPress={onOpen}>
          <AppText style={styles.body} variant="body">
            {shown}
            {longBody ? (
              <AppText
                color="brand"
                onPress={() => setExpanded((value) => !value)}
                variant="body"
                weight="semibold">
                {expanded ? '  See less' : '  See more'}
              </AppText>
            ) : null}
          </AppText>
        </Pressable>
      ) : (
        <View style={styles.bodySpacer} />
      )}

      {achievement?.note ? (
        <AppText color="secondary" style={styles.note} variant="caption">
          {achievement.note}
        </AppText>
      ) : null}

      {onHashtagPress && post.tags?.some((tag) => tag.startsWith('#')) ? (
        <View style={styles.tagRow}>
          {post.tags
            .filter((tag) => tag.startsWith('#'))
            .slice(0, 6)
            .map((tag) => (
              <Pressable
                accessibilityRole="link"
                key={tag}
                onPress={() => onHashtagPress(tag)}
                style={[
                  styles.tagChip,
                  { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
                ]}>
                <AppText color="brand" variant="caption" weight="semibold">
                  {tag}
                </AppText>
              </Pressable>
            ))}
        </View>
      ) : null}

      {poll ? (
        <FeedPollBlock
          busy={voteBusy}
          onVote={(optionId) => void vote(optionId)}
          poll={poll}
          votedOptionId={votedOptionId}
        />
      ) : null}

      {post.reshareFrom ? <FeedReshareBlock reshare={post.reshareFrom} /> : null}

      {mediaSlot ? (
        mediaSlot
      ) : post.videoUri ? (
        <Pressable
          accessibilityLabel="Play video"
          accessibilityRole="button"
          onPress={() => setVideoOpen(true)}
          style={styles.mediaWrap}>
          <View style={[styles.media, styles.videoTile]}>
            <View style={styles.playBadge}>
              <Play color="#FFFFFF" fill="#FFFFFF" size={ms(22)} />
            </View>
          </View>
        </Pressable>
      ) : photos.length > 1 ? (
        <FeedMediaCarousel onPress={(index) => setPhotoOpen(index)} uris={photos} />
      ) : photos[0] && !imageFailed ? (
        <Pressable accessibilityRole="button" onPress={() => setPhotoOpen(0)}>
          <View style={styles.mediaWrap}>
            <Image
              onError={() => setImageFailed(true)}
              source={{ uri: photos[0] }}
              style={styles.media}
            />
          </View>
        </Pressable>
      ) : null}

      {photoOpen !== null || videoOpen ? (
        <FeedMediaViewer
          initialIndex={photoOpen ?? 0}
          onAuthorPress={
            onAuthorPress
              ? () => {
                  setPhotoOpen(null);
                  setVideoOpen(false);
                  onAuthorPress();
                }
              : undefined
          }
          onClose={() => {
            setPhotoOpen(null);
            setVideoOpen(false);
          }}
          post={{
            name: post.author.name,
            initials: post.author.initials,
            avatarColor: post.author.avatarColor,
            avatarUri: post.author.avatarUri,
            verified: post.author.verified,
            timeLabel: post.createdLabel,
            caption: post.body,
            tags: post.tags ?? [],
            likesLabel: post.likesLabel,
            commentsLabel: post.commentsLabel,
          }}
          uris={photos}
          videoUri={videoOpen ? post.videoUri : null}
          visible
        />
      ) : null}

      <View style={styles.stats}>
        <Pressable accessibilityRole="button" onPress={onComment}>
          <AppText color="muted" variant="caption">
            {post.likesLabel} reactions · {post.commentsLabel} comments
          </AppText>
        </Pressable>
      </View>

      <View style={[styles.actions, { borderTopColor: theme.colors.border }]}>
        <Action label={post.likesLabel} onPress={onReact}>
          <Heart
            color={liked ? theme.colors.danger : theme.colors.text}
            fill={liked ? theme.colors.danger : 'transparent'}
            size={ms(18)}
            strokeWidth={2}
          />
        </Action>
        <Action label={post.commentsLabel} onPress={onComment}>
          <MessageCircle color={theme.colors.text} size={ms(18)} strokeWidth={2} />
        </Action>
        <Action label={post.sharesLabel} onPress={onShare}>
          <Send color={theme.colors.text} size={ms(18)} strokeWidth={2} />
        </Action>
        <Action
          label="Reshare"
          onPress={() => {
            if (!requireMember('Join to reshare', 'Sign in to reshare this post to your feed.')) {
              return;
            }
            setReshareOpen(true);
          }}>
          <Repeat2 color={theme.colors.text} size={ms(18)} strokeWidth={2} />
        </Action>
        <Pressable
          accessibilityLabel="Save"
          accessibilityRole="button"
          hitSlop={ms(6)}
          onPress={onSave}
          style={styles.bookmark}>
          <Bookmark
            color={saved ? theme.colors.primary : theme.colors.text}
            fill={saved ? theme.colors.primary : 'transparent'}
            size={ms(18)}
            strokeWidth={2}
          />
        </Pressable>
      </View>

      <FeedReshareSheet
        authorName={post.reshareFrom?.authorName || post.author.name}
        busy={reshareBusy}
        onClose={() => {
          if (!reshareBusy) {
            setReshareOpen(false);
          }
        }}
        onSubmit={(caption) => void submitReshare(caption)}
        visible={reshareOpen}
      />
      <JoinToContinueSheet
        message={joinCopy.message}
        onClose={() => setJoinOpen(false)}
        title={joinCopy.title}
        visible={joinOpen}
      />
    </View>
  );
}

type ActionProps = {
  children: ReactNode;
  label: string;
  onPress: () => void;
};

function Action({ children, label, onPress }: ActionProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.action, { opacity: pressed ? 0.7 : 1 }]}>
      {children}
      <AppText
        numberOfLines={1}
        style={{
          color: theme.colors.text,
          fontSize: fontSize(12),
          lineHeight: lineHeight(12, 1.2),
        }}
        variant="caption">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: ms(22),
    paddingTop: vs(14),
    overflow: 'hidden',
    shadowColor: '#0D1E34',
    shadowOffset: { width: 0, height: vs(8) },
    shadowOpacity: 0.07,
    shadowRadius: ms(16),
    elevation: ms(3),
  },
  achieveBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: s(8),
    paddingHorizontal: s(14),
    paddingVertical: vs(8),
    marginTop: vs(-14),
    marginBottom: vs(12),
  },
  achieveText: {
    flex: 1,
    minWidth: 0,
  },
  verifyPill: {
    borderRadius: ms(8),
    paddingHorizontal: s(8),
    paddingVertical: vs(2),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: s(14),
  },
  identityHit: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 0,
  },
  avatar: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: s(10),
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  identity: {
    flex: 1,
    minWidth: 0,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: vs(22),
  },
  name: {
    flexShrink: 1,
    includeFontPadding: true,
    lineHeight: lineHeight(13, 1.2),
  },
  verified: {
    width: ms(16),
    height: ms(16),
    marginLeft: s(4),
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: vs(3),
    minHeight: vs(20),
  },
  metaText: {
    flexShrink: 1,
    includeFontPadding: true,
    lineHeight: lineHeight(12, 1.2),
  },
  metaDot: {
    width: ms(3),
    height: ms(3),
    borderRadius: ms(1.5),
    marginHorizontal: s(6),
  },
  metaIcon: {
    width: ms(16),
    height: ms(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: s(8),
  },
  follow: {
    minHeight: ms(28),
    paddingHorizontal: s(12),
    borderRadius: ms(14),
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  followLabel: {
    includeFontPadding: true,
  },
  moreBtn: {
    width: ms(32),
    height: ms(32),
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(6),
    paddingHorizontal: s(14),
    paddingTop: vs(10),
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(4),
    borderRadius: ms(10),
    paddingHorizontal: s(8),
    paddingVertical: vs(4),
  },
  body: {
    paddingHorizontal: s(14),
    paddingTop: vs(12),
    paddingBottom: vs(10),
  },
  bodySpacer: {
    height: vs(12),
  },
  note: {
    paddingHorizontal: s(14),
    paddingBottom: vs(8),
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(6),
    paddingHorizontal: s(14),
    marginBottom: vs(8),
  },
  tagChip: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(12),
    paddingHorizontal: s(10),
    paddingVertical: vs(4),
  },
  mediaWrap: {
    paddingHorizontal: s(10),
  },
  media: {
    width: '100%',
    height: vs(210),
    borderRadius: ms(16),
  },
  videoTile: {
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBadge: {
    width: ms(52),
    height: ms(52),
    borderRadius: ms(26),
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: ms(3),
  },
  stats: {
    paddingHorizontal: s(14),
    paddingTop: vs(10),
    paddingBottom: vs(8),
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: s(4),
    minHeight: ms(48),
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(5),
    paddingHorizontal: s(8),
    paddingVertical: vs(10),
    minHeight: ms(44),
    flexShrink: 1,
  },
  bookmark: {
    marginLeft: 'auto',
    paddingHorizontal: s(12),
    minHeight: ms(44),
    justifyContent: 'center',
  },
});
