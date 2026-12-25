/**
 * Saved post drafts — `/posts/drafts` list plus save / delete.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { feedApi } from '@/features/feed/api/feed.api';
import type { FeedComposeInput } from '@/features/feed/components/FeedComposeSheet';
import { payloadFromCompose } from '@/features/feed/lib/compose-post-payload';
import {
  resolveComposeMedia,
  type ComposeMediaItem,
} from '@/features/feed/lib/upload-post-image';

export const draftKeys = {
  all: ['post-drafts'] as const,
  list: (session: string) => [...draftKeys.all, 'list', session] as const,
};

export type SaveDraftInput = FeedComposeInput & {
  media: ComposeMediaItem[];
  draftId?: string | null;
};

export function usePostDrafts(token: string | null | undefined, enabled: boolean) {
  const queryClient = useQueryClient();

  const draftsQuery = useQuery({
    queryKey: draftKeys.list(token || 'guest'),
    queryFn: () => feedApi.listDrafts(token as string),
    enabled: Boolean(token) && enabled,
    staleTime: 15_000,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: draftKeys.all });

  const saveDraft = useMutation({
    mutationFn: async (input: SaveDraftInput) => {
      if (!token) {
        throw new Error('Not signed in');
      }
      const media = await resolveComposeMedia(input.media, token);
      const payload = payloadFromCompose(input, media);
      if (input.draftId) {
        return feedApi.updatePost(
          input.draftId,
          {
            content: payload.content,
            media,
            type: payload.type,
            poll: payload.poll,
            question: payload.question,
            isAskMentor: payload.isAskMentor,
            achievement: payload.achievement,
            postedAsInstitute: payload.postedAsInstitute,
            postedAsInstituteId: payload.postedAsInstituteId,
          },
          token,
        );
      }
      return feedApi.createPost(
        {
          ...payload,
          media,
          status: 'draft',
        },
        token,
      );
    },
    onSuccess: invalidate,
  });

  const deleteDraft = useMutation({
    mutationFn: (draftId: string) => feedApi.deletePost(draftId, token as string),
    onSuccess: invalidate,
  });

  return { draftsQuery, saveDraft, deleteDraft };
}
