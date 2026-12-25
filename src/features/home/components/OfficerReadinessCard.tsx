/**
 * Compact officer readiness on My Space. Hidden for educators and institutes.
 */

import { Pressable, StyleSheet, View } from 'react-native';

import type { OfficerReadiness } from '@/features/profile/types/profile.types';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type OfficerReadinessCardProps = {
  readiness?: OfficerReadiness | null;
  onOpenProfile?: () => void;
  onEditProfile: () => void;
};

export function OfficerReadinessCard({
  readiness,
  onOpenProfile,
  onEditProfile,
}: OfficerReadinessCardProps) {
  const theme = useTheme();
  const score = Math.max(0, Math.min(100, Math.round(readiness?.score ?? 0)));

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
        },
      ]}>
      <AppText variant="label" weight="semibold">
        Officer readiness
      </AppText>
      {readiness ? (
        <>
          <AppText color="brand" variant="caption" weight="semibold">
            {readiness.bandLabel} · {score}
          </AppText>
          <View style={[styles.track, { backgroundColor: theme.colors.primaryMuted }]}>
            <View
              style={[
                styles.fill,
                { width: `${score}%`, backgroundColor: theme.colors.primary },
              ]}
            />
          </View>
          <AppText color="muted" variant="caption">
            Rule-based index from your defence portfolio — not an SSB grade.
          </AppText>
          {onOpenProfile ? (
            <Pressable accessibilityRole="button" onPress={onOpenProfile}>
              <AppText color="brand" variant="caption" weight="semibold">
                Full breakdown on your public profile
              </AppText>
            </Pressable>
          ) : null}
        </>
      ) : (
        <>
          <AppText color="secondary" variant="caption">
            Complete your profile to see a basic readiness index.
          </AppText>
          <Pressable
            accessibilityRole="button"
            onPress={onEditProfile}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: theme.colors.primary, opacity: pressed ? 0.9 : 1 },
            ]}>
            <AppText color="inverse" variant="caption" weight="semibold">
              Edit profile
            </AppText>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    paddingHorizontal: s(14),
    paddingVertical: vs(14),
    gap: vs(8),
  },
  track: {
    height: vs(8),
    borderRadius: ms(999),
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: ms(999),
  },
  cta: {
    alignSelf: 'flex-start',
    borderRadius: ms(999),
    paddingHorizontal: s(12),
    paddingVertical: vs(8),
  },
});
