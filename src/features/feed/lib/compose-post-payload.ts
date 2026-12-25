/**
 * Turns a composer submit into the same create-post body the web app sends.
 */

import type { FeedComposeInput } from '@/features/feed/components/FeedComposeSheet';
import type { CreatePostInput, FeedPostType } from '@/features/feed/types/feed.types';

export function payloadFromCompose(
  input: FeedComposeInput,
  media: CreatePostInput['media'],
  options?: { communityId?: string; fallbackType?: FeedPostType },
): CreatePostInput {
  const type =
    input.type && input.type !== 'text'
      ? input.type
      : options?.fallbackType || (media?.length ? 'image' : 'text');

  return {
    content: input.content,
    type,
    visibility: 'public',
    categories: ['motivation'],
    communityId: options?.communityId,
    media,
    poll: type === 'poll' ? input.poll : undefined,
    question: type === 'question' ? input.question : undefined,
    isAskMentor: type === 'question' ? Boolean(input.question?.isAskMentor) : undefined,
    achievement: type === 'achievement' ? input.achievement : undefined,
    postedAsInstitute: Boolean(input.postedAsInstitute),
    postedAsInstituteId: input.postedAsInstitute
      ? input.postedAsInstituteId
      : undefined,
  };
}
