/**
 * Shared BIGB posts in chat — parse the post id and build a caption + link body.
 */

import type { FeedPost } from '@/features/feed/types/feed.types';

const POST_PATH = /\/posts\/([a-f\d]{24})\b/i;

export function parseSharedPostId(body?: string | null): string | null {
  const match = String(body || '').match(POST_PATH);
  return match?.[1] || null;
}

export function sharedPostFallbackCaption(body?: string | null): string {
  return String(body || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(
      (line) =>
        Boolean(line) &&
        !POST_PATH.test(line) &&
        !/^https?:\/\//i.test(line) &&
        !/^shared a post on bigb:?$/i.test(line),
    )
    .join(' ')
    .replace(/^shared a post on bigb:\s*/i, '')
    .trim();
}

function postKindLabel(post: FeedPost): string {
  if (post.type === 'poll') {
    return 'Poll';
  }
  if (post.type === 'question') {
    return 'Question';
  }
  if (post.type === 'achievement') {
    return 'Achievement';
  }
  if (post.type === 'video' || post.media?.some((item) => item.mediaType === 'video')) {
    return 'Clip';
  }
  if (post.media?.some((item) => item.mediaType === 'image')) {
    return 'Photo';
  }
  return 'Post';
}

export function sharedPostCaption(post: FeedPost): string {
  const text = String(post.content || '').trim();
  if (text) {
    return text;
  }
  if (post.type === 'achievement' && post.achievement?.board) {
    return post.achievement.board;
  }
  if (post.type === 'poll' && post.poll?.options?.length) {
    return post.poll.options.map((option) => option.text).filter(Boolean).join(' · ');
  }
  return postKindLabel(post);
}

/**
 * Chat and outbound share text: author, post content, then the link.
 */
export function buildSharedPostText(post: FeedPost | null, url: string): string {
  const author = post?.author?.fullName?.trim() || 'BIGB member';
  const caption = post ? sharedPostCaption(post) : '';
  const lines = [`${author} on BIGB`];
  if (caption) {
    lines.push(caption.slice(0, 700));
  }
  if (url) {
    lines.push(url);
  }
  return lines.join('\n');
}
