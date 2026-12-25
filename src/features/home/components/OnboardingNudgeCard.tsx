/**
 * Soft reminder when a student skipped or left onboarding unfinished.
 */

import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Sparkles, X } from 'lucide-react-native';

import { isLearnerUser } from '@/features/auth/lib/auth-routing';
import type { AuthUser } from '@/features/auth/types/auth.types';
import {
  isOnboardingNudgeSnoozed,
  snoozeOnboardingNudge,
} from '@/features/home/lib/onboarding-nudge';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type OnboardingNudgeCardProps = {
  user: AuthUser | null;
  onContinue: () => void;
};

export function OnboardingNudgeCard({ user, onContinue }: OnboardingNudgeCardProps) {
  const theme = useTheme();
  const [hidden, setHidden] = useState(() =>
    user ? isOnboardingNudgeSnoozed(user.id) : true,
  );
  const status = user?.onboarding?.status || 'pending';

  if (
    !user ||
    hidden ||
    user.accountStatus !== 'active' ||
    !isLearnerUser(user) ||
    status === 'completed'
  ) {
    return null;
  }

  const started = status === 'in_progress';
  const dismiss = () => {
    snoozeOnboardingNudge(user.id);
    setHidden(true);
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
        },
      ]}>
      <View style={[styles.icon, { backgroundColor: theme.colors.primaryMuted }]}>
        <Sparkles color={theme.colors.primary} size={ms(18)} strokeWidth={2.1} />
      </View>
      <View style={styles.copy}>
        <AppText numberOfLines={2} variant="label" weight="semibold">
          {started ? 'Finish setting up your profile' : 'Personalise your BIGB experience'}
        </AppText>
        <AppText color="secondary" variant="caption">
          Add your goal, exams and exam date for a countdown and better suggestions.
        </AppText>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={onContinue}
            style={({ pressed }) => [
              styles.primary,
              { backgroundColor: theme.colors.primary, opacity: pressed ? 0.9 : 1 },
            ]}>
            <AppText color="inverse" variant="caption" weight="semibold">
              {started ? 'Continue setup' : 'Get started'}
            </AppText>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={dismiss} style={styles.later}>
            <AppText color="secondary" variant="caption" weight="semibold">
              Maybe later
            </AppText>
          </Pressable>
        </View>
      </View>
      <Pressable
        accessibilityLabel="Dismiss setup reminder"
        accessibilityRole="button"
        hitSlop={ms(8)}
        onPress={dismiss}
        style={styles.close}>
        <X color={theme.colors.textMuted} size={ms(16)} strokeWidth={2.2} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: ms(10),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(12),
    paddingRight: s(28),
  },
  icon: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(12),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: vs(4),
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: ms(8),
    marginTop: vs(6),
  },
  primary: {
    borderRadius: ms(10),
    paddingHorizontal: s(12),
    paddingVertical: vs(8),
  },
  later: {
    paddingHorizontal: s(6),
    paddingVertical: vs(8),
  },
  close: {
    position: 'absolute',
    top: vs(10),
    right: s(10),
  },
});
