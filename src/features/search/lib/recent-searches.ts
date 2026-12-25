/**
 * Recent search queries kept on this phone.
 */

import { StorageKeys } from '@/shared/constants/storage-keys';
import { storage } from '@/shared/storage/mmkv';

const MAX = 6;

export function readRecentSearches(): string[] {
  const raw = storage.getString(StorageKeys.SEARCH_RECENT);
  if (!raw) {
    return [];
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed
      .map((item) => String(item || '').trim())
      .filter(Boolean)
      .slice(0, MAX);
  } catch {
    return [];
  }
}

export function rememberSearch(q: string): string[] {
  const value = q.trim();
  if (value.length < 2) {
    return readRecentSearches();
  }
  const next = [
    value,
    ...readRecentSearches().filter((item) => item.toLowerCase() !== value.toLowerCase()),
  ].slice(0, MAX);
  storage.setString(StorageKeys.SEARCH_RECENT, JSON.stringify(next));
  return next;
}

export function removeRecentSearch(q: string): string[] {
  const next = readRecentSearches().filter(
    (item) => item.toLowerCase() !== q.trim().toLowerCase(),
  );
  storage.setString(StorageKeys.SEARCH_RECENT, JSON.stringify(next));
  return next;
}

export function clearRecentSearches(): void {
  storage.remove(StorageKeys.SEARCH_RECENT);
}
