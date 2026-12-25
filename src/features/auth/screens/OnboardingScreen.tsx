/**
 * Aspirant onboarding — syncs to `/onboarding/complete` (same as web).
 */

import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Target } from 'lucide-react-native';

import {
  AuthField,
  AuthTextInput,
} from '@/features/auth/components/AuthFields';
import { onboardingApi } from '@/features/auth/api/onboarding.api';
import { SubjectPicker } from '@/features/auth/components/SubjectPicker';
import {
  isDefenceExam,
  isExamGoalValue,
  type ExamGoalValue,
} from '@/features/auth/constants/exam-goals';
import {
  completeOnboarding,
  defenceGoalFromService,
  serviceFromExam,
  type PrepStage,
} from '@/features/auth/lib/onboarding-storage';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, BrandLogo, Button, Screen } from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

const PREP_STAGES: Array<{ value: PrepStage; label: string }> = [
  { value: 'exploring', label: 'Just starting' },
  { value: 'written_prep', label: 'Written exam prep' },
  { value: 'ssb_prep', label: 'SSB prep' },
  { value: 'conference_out', label: 'Conference out' },
  { value: 'recommended', label: 'Recommended' },
  { value: 'medical', label: 'Medical stage' },
];

const SERVICES: Array<{ value: string; label: string }> = [
  { value: 'army', label: 'Army' },
  { value: 'navy', label: 'Navy' },
  { value: 'air_force', label: 'Air Force' },
  { value: 'multiple', label: 'Multiple' },
];

export type OnboardingScreenProps = {
  /** Called after server + local onboarding is persisted. */
  onComplete?: () => void;
};

/**
 * Multi-step aspirant onboarding — required server fields + optional institute code.
 */
export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const theme = useTheme();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  const setUser = useAuthStore((state) => state.setUser);

  const initialGoal = useMemo(() => {
    const fromUser = user?.examGoal;
    if (fromUser && isExamGoalValue(fromUser)) {
      return fromUser;
    }
    return '' as ExamGoalValue | '';
  }, [user?.examGoal]);

  const [step, setStep] = useState(0);
  const [examGoal, setExamGoal] = useState<ExamGoalValue | ''>(initialGoal);
  const [preferredService, setPreferredService] = useState(
    initialGoal ? serviceFromExam(initialGoal) : '',
  );
  const [instituteCode, setInstituteCode] = useState('');
  const [skippedInstitute, setSkippedInstitute] = useState(false);
  const [attemptDate, setAttemptDate] = useState('');
  const [prepStage, setPrepStage] = useState<PrepStage | ''>('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const finish = async (didSkipInstitute: boolean) => {
    const defence = isDefenceExam(examGoal);
    const service = defence ? preferredService : preferredService || 'multiple';
    if (!user?.id || !token || !examGoal || !prepStage || (defence && !service)) {
      return;
    }

    const defenceGoal = defenceGoalFromService(service);
    const answers = {
      examGoals: [examGoal],
      defenceGoals: [defenceGoal],
      preferredService: service,
      preparationStage: prepStage,
      attemptDate: attemptDate.trim(),
    };

    setBusy(true);
    try {
      const code = didSkipInstitute
        ? ''
        : instituteCode.trim().toUpperCase();
      const result = await onboardingApi.complete(
        token,
        answers,
        code ? { instituteCode: code } : undefined,
      );
      if (result.user) {
        setUser(result.user);
      }

      completeOnboarding({
        userId: user.id,
        examGoal,
        instituteCode: code,
        skippedInstituteCode: didSkipInstitute || !code,
        attemptDate: attemptDate.trim(),
        prepStage,
        preferredService: service,
        defenceGoal,
        completedAt: new Date().toISOString(),
      });

      showToast.success('Welcome aboard', 'Your prep profile is saved.');
      onComplete?.();
    } catch (err) {
      showErrorToast(err, 'Could not save onboarding.', 'Onboarding');
      setError('Could not save. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  const skipAll = async () => {
    if (!token || !user?.id) {
      return;
    }
    setBusy(true);
    try {
      const result = await onboardingApi.skip(token);
      if (result.user) {
        setUser(result.user);
      }
      completeOnboarding({
        userId: user.id,
        examGoal: examGoal || '',
        instituteCode: '',
        skippedInstituteCode: true,
        attemptDate: '',
        prepStage: '',
        preferredService: '',
        defenceGoal: '',
        completedAt: new Date().toISOString(),
      });
      showToast.info('Skipped for now', 'You can refine goals later on web.');
      onComplete?.();
    } catch (err) {
      showErrorToast(err, 'Could not skip onboarding.', 'Onboarding');
    } finally {
      setBusy(false);
    }
  };

  const goNext = () => {
    setError(null);

    if (step === 0) {
      if (!examGoal) {
        const message = 'Choose what you want to learn.';
        setError(message);
        showToast.warning('Almost there', message);
        return;
      }
      if (isDefenceExam(examGoal) && !preferredService) {
        setPreferredService(serviceFromExam(examGoal));
      }
      if (!isDefenceExam(examGoal) && !preferredService) {
        setPreferredService('multiple');
      }
      setStep(1);
      return;
    }

    if (step === 1) {
      const code = instituteCode.trim();
      if (code && code.length < 4) {
        const message =
          'Institute code must be at least 4 characters, or skip.';
        setError(message);
        showToast.warning('Invalid code', message);
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!prepStage) {
        const message = 'Select your preparation stage.';
        setError(message);
        showToast.warning('Almost there', message);
        return;
      }
      if (attemptDate.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(attemptDate.trim())) {
        const message = 'Use attempt date as YYYY-MM-DD, or leave blank.';
        setError(message);
        showToast.warning('Invalid date', message);
        return;
      }
      void finish(skippedInstitute || !instituteCode.trim());
    }
  };

  return (
    <Screen contentStyle={styles.content} scroll>
      <View
        style={[
          styles.iconWrap,
          { backgroundColor: theme.colors.primaryMuted },
        ]}>
        <Target color={theme.colors.primary} size={ms(28)} />
      </View>
      <BrandLogo align="center" size="auth" />
      <AppText style={styles.heading} variant="subtitle">
        {step === 0
          ? 'What you want to learn'
          : step === 1
            ? 'Institute code'
            : 'Prep plan'}
      </AppText>
      <AppText color="secondary" style={styles.copy} variant="body">
        {step === 0
          ? 'We save this on your account so home, mentor, and courses stay personal.'
          : step === 1
            ? 'Optional. Saved on this phone for now — you can skip.'
            : 'Where you are in prep. This syncs to your BIGB profile.'}
      </AppText>

      <AppText color="muted" style={styles.step} variant="caption">
        Step {step + 1} of 3
      </AppText>

      {step === 0 ? (
        <View style={styles.block}>
          <SubjectPicker
            onToggle={(value) => {
              setExamGoal(value);
              setPreferredService(
                isDefenceExam(value) ? serviceFromExam(value) : 'multiple',
              );
            }}
            selected={examGoal ? [examGoal] : []}
          />
          {isDefenceExam(examGoal) ? (
            <>
              <AppText color="secondary" style={styles.serviceLabel} variant="caption">
                Preferred service
              </AppText>
              <View style={styles.chips}>
                {SERVICES.map((option) => {
                  const selected = preferredService === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setPreferredService(option.value)}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: selected
                            ? theme.colors.primary
                            : theme.colors.surface,
                          borderColor: selected
                            ? theme.colors.primary
                            : theme.colors.border,
                        },
                      ]}>
                      <AppText
                        color={selected ? 'inverse' : 'primary'}
                        variant="label">
                        {option.label}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : null}
        </View>
      ) : null}

      {step === 1 ? (
        <AuthField label="Institute code (optional)">
          <AuthTextInput
            autoCapitalize="characters"
            onChangeText={setInstituteCode}
            placeholder="e.g. BIGB1234"
            value={instituteCode}
          />
        </AuthField>
      ) : null}

      {step === 2 ? (
        <View style={styles.stepTwo}>
          <AuthField label="Target attempt date (optional)">
            <AuthTextInput
              onChangeText={setAttemptDate}
              placeholder="YYYY-MM-DD"
              value={attemptDate}
            />
          </AuthField>
          <AppText color="secondary" variant="caption">
            Preparation stage
          </AppText>
          <View style={styles.chips}>
            {PREP_STAGES.map((option) => {
              const selected = prepStage === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setPrepStage(option.value)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected
                        ? theme.colors.primaryMuted
                        : theme.colors.surface,
                      borderColor: selected
                        ? theme.colors.primary
                        : theme.colors.border,
                    },
                  ]}>
                  <AppText
                    color={selected ? 'brand' : 'primary'}
                    variant="caption">
                    {option.label}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {error ? (
        <AppText color="danger" variant="caption">
          {error}
        </AppText>
      ) : null}

      <View style={styles.actions}>
        <Button fullWidth loading={busy} onPress={goNext}>
          {step === 2 ? 'Finish & open home' : 'Continue'}
        </Button>
        {step === 1 ? (
          <Button
            disabled={busy}
            fullWidth
            onPress={() => {
              setInstituteCode('');
              setSkippedInstitute(true);
              setStep(2);
            }}
            variant="secondary">
            Skip for now
          </Button>
        ) : null}
        {step === 0 ? (
          <Button disabled={busy} fullWidth loading={busy} onPress={() => void skipAll()} variant="ghost">
            Skip onboarding
          </Button>
        ) : null}
        {step > 0 ? (
          <Button
            disabled={busy}
            fullWidth
            onPress={() => setStep((s) => s - 1)}
            variant="ghost">
            Back
          </Button>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingTop: vs(8),
    paddingBottom: vs(40),
    gap: ms(12),
  },
  iconWrap: {
    width: ms(56),
    height: ms(56),
    borderRadius: ms(28),
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  heading: {
    textAlign: 'center',
  },
  copy: {
    textAlign: 'center',
  },
  step: {
    textAlign: 'center',
    marginBottom: vs(4),
  },
  block: {
    gap: ms(10),
  },
  serviceLabel: {
    marginTop: vs(6),
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: ms(8),
  },
  chip: {
    borderWidth: 1,
    borderRadius: ms(999),
    paddingHorizontal: s(14),
    paddingVertical: vs(10),
  },
  stepTwo: {
    gap: ms(12),
  },
  actions: {
    gap: ms(10),
    marginTop: vs(12),
  },
});
