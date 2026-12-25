/**
 * Root navigation ref so workspace switches can leave nested tabs and sheets.
 */

import { createNavigationContainerRef } from '@react-navigation/native';

import type { RootStackParamList } from '@/app/navigation/types';

export const rootNavigationRef =
  createNavigationContainerRef<RootStackParamList>();
