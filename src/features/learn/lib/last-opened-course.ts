/**
 * Last opened course on this phone. My Learning uses this when the list API
 * hides an unpublished course the student already joined.
 */

import { StorageKeys } from '@/shared/constants/storage-keys';
import { storage } from '@/shared/storage/mmkv';

export type LastOpenedCourse = {
  userId: string;
  slug: string;
  title: string;
};

export function rememberOpenedCourse(input: LastOpenedCourse): void {
  if (!input.userId || !input.slug) {
    return;
  }
  storage.setString(StorageKeys.LAST_OPENED_COURSE, JSON.stringify(input));
}

export function readLastOpenedCourse(userId: string | null | undefined): LastOpenedCourse | null {
  if (!userId) {
    return null;
  }
  const raw = storage.getString(StorageKeys.LAST_OPENED_COURSE);
  if (!raw) {
    return null;
  }
  try {
    const parsed = JSON.parse(raw) as LastOpenedCourse;
    if (parsed?.userId !== userId || !parsed.slug) {
      return null;
    }
    return {
      userId: parsed.userId,
      slug: parsed.slug,
      title: parsed.title || parsed.slug,
    };
  } catch {
    return null;
  }
}
