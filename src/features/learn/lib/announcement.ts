/**
 * Learner announcements — hide anything the backend has not made due yet.
 */

import type { CourseAnnouncementItem } from '@/features/learn/types/course.types';

export function isDueAnnouncement(item: CourseAnnouncementItem, now = Date.now()): boolean {
  if (item.status === 'scheduled') {
    return false;
  }
  if (item.publishedAt) {
    const published = new Date(item.publishedAt).getTime();
    return Number.isFinite(published) ? published <= now : true;
  }
  if (item.scheduledAt) {
    const scheduled = new Date(item.scheduledAt).getTime();
    if (Number.isFinite(scheduled) && scheduled > now) {
      return false;
    }
  }
  return true;
}

export function dueAnnouncements(
  items: CourseAnnouncementItem[] | undefined,
): CourseAnnouncementItem[] {
  return (items ?? []).filter((item) => isDueAnnouncement(item));
}
