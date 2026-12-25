/**
 * Application notices and preference labels. Matches web notification-display.
 */

import type {
  AppNotification,
  NotificationCategory,
} from '@/features/notifications/types/notification.types';

export const PREF_LABELS: Record<NotificationCategory, string> = {
  social: 'Posts & comments',
  network: 'Network',
  mentions: 'Mentions',
  learning: 'Learning & reminders',
  alerts: 'Applications and alerts',
  community: 'Community announcements',
};

export const PREF_ORDER: NotificationCategory[] = [
  'alerts',
  'social',
  'network',
  'mentions',
  'learning',
  'community',
];

function hrefOf(item: { href?: string }): string {
  return String(item.href || '').split('?')[0] || '';
}

/**
 * Join requests, course review, instructor assignment, and enrollments.
 */
export function isApplicationNotification(item: {
  kind: string;
  href?: string;
}): boolean {
  if (item.kind === 'institute') {
    return true;
  }
  const href = hrefOf(item);
  return (
    href.startsWith('/institute/team') ||
    href.startsWith('/institute/courses') ||
    href.startsWith('/institute/enrollments') ||
    href.startsWith('/educator/collaborations') ||
    href.startsWith('/educator/courses')
  );
}

export function applicationLabel(item: AppNotification): string {
  const href = hrefOf(item);
  const text = `${item.headline} ${item.detail || ''}`.toLowerCase();

  if (href.startsWith('/institute/enrollments') || text.includes('enrolled')) {
    return 'Enrollment';
  }
  if (
    href.startsWith('/institute/courses') ||
    text.includes('approval') ||
    text.includes('submitted a course')
  ) {
    return 'Course approval';
  }
  if (href.startsWith('/educator/courses') || text.includes('assigned as instructor')) {
    return 'Instructor assignment';
  }
  if (
    href.startsWith('/institute/team') ||
    href.startsWith('/educator/collaborations') ||
    text.includes('join') ||
    text.includes('instructor request')
  ) {
    return 'Join request';
  }
  return 'Application';
}
