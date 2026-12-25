/**
 * Turn a saved highlight into a story tray the viewer can play.
 */

import type {
  DayBriefHighlight,
  DayBriefItem,
  DayBriefTray,
} from '@/features/feed/types/feed.types';

export function highlightToTray(input: {
  highlight: DayBriefHighlight;
  authorId: string;
  name: string;
  username?: string;
  avatarUrl?: string | null;
  isSelf: boolean;
}): DayBriefTray {
  const items: DayBriefItem[] = (input.highlight.items || []).map((item) => {
    const mediaType = item.mediaType || 'image';
    const poster = item.thumbnailUrl || item.mediaUrl || '';
    return {
      id: item.id,
      title: input.highlight.title,
      caption: item.caption || '',
      posterUrl: poster,
      videoUrl: mediaType === 'video' ? item.mediaUrl : undefined,
      mediaUrl: item.mediaUrl,
      mediaType,
      backgroundColor: item.backgroundColor,
      overlayText: item.overlayText,
      overlayStyle: item.overlayStyle,
      stickers: item.stickers,
      durationSec: item.durationSec,
      musicLabel: item.musicLabel,
      creator: {
        id: input.authorId,
        name: input.name,
        username: input.username,
        avatarUrl: input.avatarUrl || '',
      },
    };
  });

  return {
    creatorId: input.authorId,
    name: input.name,
    username: input.username,
    avatarUrl: input.avatarUrl || undefined,
    isSelf: input.isSelf,
    unseen: false,
    items,
  };
}
