/**
 * Exam countdown snapshot for the student My Space desk.
 */

import { Pressable, StyleSheet, View } from 'react-native';
import { CalendarClock, Shield, Target } from 'lucide-react-native';

import { daysUntil } from '@/features/home/lib/days-until';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type PrepCountdownCardProps = {
  attemptDate?: string | null;
  missionDone: number;
  missionTotal: number;
  readinessScore?: number | null;
  readinessBand?: string | null;
  hideReadiness?: boolean;
  onSetDate: () => void;
};

export function PrepCountdownCard({
  attemptDate,
  missionDone,
  missionTotal,
  readinessScore,
  readinessBand,
  hideReadiness = false,
  onSetDate,
}: PrepCountdownCardProps) {
  const theme = useTheme();
  const days = daysUntil(attemptDate ? String(attemptDate).slice(0, 10) : '');
  const hasCountdown = days !== null && days >= 0;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.background,
          borderColor: theme.colors.border,
        },
      ]}>
      <View style={styles.hero}>
        <View style={[styles.icon, { backgroundColor: theme.colors.primary }]}>
          <CalendarClock color="#FFFFFF" size={ms(20)} strokeWidth={2.1} />
        </View>
        {hasCountdown ? (
          <View style={styles.heroCopy}>
            <AppText color="secondary" variant="caption" weight="semibold">
              Exam countdown
            </AppText>
            <AppText style={styles.days} variant="title" weight="bold">
              {days}
              <AppText color="secondary" variant="label" weight="semibold">
                {days === 1 ? '  day' : '  days'}
              </AppText>
            </AppText>
            <AppText color="muted" variant="caption">
              to your exam
            </AppText>
          </View>
        ) : (
          <View style={styles.heroCopy}>
            <AppText variant="label" weight="semibold">
              {days !== null && days < 0 ? 'Exam date has passed' : 'No exam date yet'}
            </AppText>
            <AppText color="secondary" variant="caption">
              Add a date to see a live countdown here.
            </AppText>
            <Pressable
              accessibilityRole="button"
              onPress={onSetDate}
              style={({ pressed }) => [
                styles.cta,
                { backgroundColor: theme.colors.primary, opacity: pressed ? 0.9 : 1 },
              ]}>
              <AppText color="inverse" variant="caption" weight="semibold">
                Set exam date
              </AppText>
            </Pressable>
          </View>
        )}
      </View>

      <View style={[styles.stats, { borderTopColor: theme.colors.border }]}>
        <View
          style={[
            styles.stat,
            hideReadiness ? null : { borderRightColor: theme.colors.border },
            hideReadiness ? styles.statSolo : { borderRightWidth: StyleSheet.hairlineWidth },
          ]}>
          <View style={styles.statLabel}>
            <Target color={theme.colors.primary} size={ms(14)} strokeWidth={2.2} />
            <AppText color="secondary" variant="caption" weight="semibold">
              Mission
            </AppText>
          </View>
          <AppText variant="subtitle" weight="bold">
            {missionTotal ? `${missionDone}/${missionTotal}` : '—'}
          </AppText>
          <AppText color="muted" variant="caption">
            {missionTotal ? 'tasks done today' : 'unlocks with a course'}
          </AppText>
        </View>
        {hideReadiness ? null : (
          <View style={styles.stat}>
            <View style={styles.statLabel}>
              <Shield color={theme.colors.primary} size={ms(14)} strokeWidth={2.2} />
              <AppText color="secondary" variant="caption" weight="semibold">
                Readiness
              </AppText>
            </View>
            <AppText variant="subtitle" weight="bold">
              {typeof readinessScore === 'number' ? readinessScore : '—'}
            </AppText>
          <AppText color="muted" numberOfLines={2} variant="caption">
            {readinessBand || 'Complete your profile'}
          </AppText>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(18),
    overflow: 'hidden',
  },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(12),
    paddingHorizontal: s(14),
    paddingVertical: vs(14),
  },
  icon: {
    width: ms(44),
    height: ms(44),
    borderRadius: ms(14),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  heroCopy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
  days: {
    marginTop: vs(2),
  },
  cta: {
    alignSelf: 'flex-start',
    marginTop: vs(8),
    borderRadius: ms(999),
    paddingHorizontal: s(12),
    paddingVertical: vs(7),
  },
  stats: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  stat: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: s(14),
    paddingVertical: vs(12),
    gap: vs(2),
  },
  statSolo: {
    flex: 1,
  },
  statLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
  },
});
