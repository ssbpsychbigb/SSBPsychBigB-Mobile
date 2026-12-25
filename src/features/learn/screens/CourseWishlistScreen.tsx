/**
 * Wishlist shortcut into the Saved library Courses tab.
 */

import { useEffect } from 'react';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';

import type { RootStackParamList } from '@/app/navigation/types';
import { SocialStackChrome, Spinner } from '@/shared/ui';

type Props = NativeStackScreenProps<RootStackParamList, 'CourseWishlist'>;

/**
 * Deep links and old wishlist buttons land on Saved → Courses.
 */
export function CourseWishlistScreen({ navigation }: Props) {
  useEffect(() => {
    navigation.replace('Bookmarks', { tab: 'courses' });
  }, [navigation]);

  return (
    <SocialStackChrome subtitle="Opening saved courses" title="Saved">
      <Spinner />
    </SocialStackChrome>
  );
}
