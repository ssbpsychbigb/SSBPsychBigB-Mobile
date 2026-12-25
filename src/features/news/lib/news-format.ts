/**
 * Compact date / meta lines for news cards.
 */

export function newsTimeLabel(iso: string | null | undefined): string {
  if (!iso) {
    return '';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
  });
}

export function newsMetaLine(input: {
  categoryLabel?: string;
  publishedAt?: string | null;
  readTimeMin?: number;
  byline?: string;
}): string {
  const parts = [
    input.categoryLabel,
    newsTimeLabel(input.publishedAt),
    input.readTimeMin ? `${input.readTimeMin} min read` : '',
    input.byline,
  ].filter(Boolean);
  return parts.join(' · ');
}
