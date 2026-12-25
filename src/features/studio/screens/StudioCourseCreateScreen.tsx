/**
 * Phone create flow — name, category, price, then open the builder.
 */

import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useRootNavigate } from '@/app/navigation/useRootNavigate';
import {
  getActiveInstituteProfile,
  useAuthStore,
} from '@/features/auth';
import {
  DEFENCE_CATEGORY_OPTIONS,
  GENERAL_CATEGORY_OPTIONS,
} from '@/features/auth/constants/exam-goals';
import { courseStudioApi } from '@/features/institute/api/course-studio.api';
import {
  canChoosePublishAs,
  canCreateInstituteCourse,
} from '@/features/studio/lib/studio-access';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Button, SocialStackChrome } from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

/**
 * Creates a draft, then opens the course builder.
 */
export function StudioCourseCreateScreen() {
  const theme = useTheme();
  const goRoot = useRootNavigate();
  const token = useAuthStore((state) => state.accessToken);
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const chooseAs = canChoosePublishAs(user);
  const instituteCreate = canCreateInstituteCourse(user);
  const academy =
    user?.instituteName ||
    getActiveInstituteProfile(user)?.instituteName ||
    'your institute';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [goals, setGoals] = useState<string[]>([]);
  const [paid, setPaid] = useState(false);
  const [price, setPrice] = useState('499');
  const [publishAs, setPublishAs] = useState<'personal' | 'institute'>(
    chooseAs && instituteCreate ? 'institute' : 'personal',
  );

  const listing = useMemo(() => {
    if (user?.role === 'institute' || user?.role === 'institute_admin') {
      return `Offered by ${academy}.`;
    }
    if (publishAs === 'institute' && chooseAs) {
      return `Taught by you · from ${academy}.`;
    }
    return 'Taught on your personal brand.';
  }, [academy, chooseAs, publishAs, user?.role]);

  const create = useMutation({
    mutationFn: () => {
      if (!token) {
        throw new Error('Sign in first.');
      }
      const amount = paid ? Number(price) || 0 : 0;
      return courseStudioApi.create(
        {
          title: title.trim(),
          description: description.trim(),
          examGoals: goals,
          pricing: paid ? 'paid' : 'free',
          price: amount,
          type: 'recorded',
          difficulty: 'beginner',
          publishAs: chooseAs ? publishAs : instituteCreate ? 'institute' : 'personal',
        },
        token,
      );
    },
    onSuccess: (course) => {
      void queryClient.invalidateQueries({ queryKey: ['studio', 'mine'] });
      showToast.success('Draft created', 'Add a cover and the first lesson.');
      goRoot('StudioCourseEdit', { courseId: course.id });
    },
    onError: (error) => {
      showErrorToast(error, 'Could not create the course.', 'Studio');
    },
  });

  const toggleGoal = (value: string) => {
    setGoals((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  };

  const submit = () => {
    if (title.trim().length < 8) {
      showToast.error('Title too short', 'Use at least 8 characters.');
      return;
    }
    if (!goals.length) {
      showToast.error('Pick a category', 'Choose at least one subject.');
      return;
    }
    if (paid && (Number(price) || 0) < 99) {
      showToast.error('Price too low', 'Paid courses start at ₹99.');
      return;
    }
    create.mutate();
  };

  return (
    <SocialStackChrome
      subtitle="Name it, pick a category, then build the lessons."
      title="New course">
      <Field
        label="Title"
        onChangeText={setTitle}
        placeholder="Lighting for Film"
        value={title}
      />
      <Field
        label="Short description"
        multiline
        onChangeText={setDescription}
        placeholder="Who this is for, and what they will be able to do."
        value={description}
      />

      {chooseAs ? (
        <View style={styles.block}>
          <AppText variant="caption" weight="semibold">
            List as
          </AppText>
          <View style={styles.row}>
            {instituteCreate ? (
              <Choice
                label="Institute"
                onPress={() => setPublishAs('institute')}
                on={publishAs === 'institute'}
              />
            ) : null}
            <Choice
              label="Personal"
              onPress={() => setPublishAs('personal')}
              on={publishAs === 'personal'}
            />
          </View>
          <AppText color="muted" variant="caption">
            {listing}
          </AppText>
        </View>
      ) : (
        <AppText color="muted" variant="caption">
          {listing}
        </AppText>
      )}

      <AppText variant="caption" weight="semibold">
        Category
      </AppText>
      <View style={styles.wrap}>
        {[...GENERAL_CATEGORY_OPTIONS, ...DEFENCE_CATEGORY_OPTIONS].map(
          (item) => (
            <Choice
              key={item.value}
              label={item.label}
              on={goals.includes(item.value)}
              onPress={() => toggleGoal(item.value)}
            />
          ),
        )}
      </View>

      <View style={styles.row}>
        <Choice label="Free" on={!paid} onPress={() => setPaid(false)} />
        <Choice label="Paid" on={paid} onPress={() => setPaid(true)} />
      </View>
      {paid ? (
        <Field
          keyboardType="number-pad"
          label="Price in rupees"
          onChangeText={setPrice}
          placeholder="499"
          value={price}
        />
      ) : null}
      <AppText color="muted" variant="caption">
        Prices include GST. Learners see the same amount on the course page.
      </AppText>

      <Button loading={create.isPending} onPress={submit}>
        Create draft
      </Button>
    </SocialStackChrome>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  keyboardType,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  multiline?: boolean;
  keyboardType?: 'number-pad';
}) {
  const theme = useTheme();
  return (
    <View style={styles.block}>
      <AppText variant="caption" weight="semibold">
        {label}
      </AppText>
      <TextInput
        keyboardType={keyboardType}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        style={[
          styles.input,
          multiline ? styles.area : null,
          {
            color: theme.colors.text,
            borderColor: theme.colors.border,
            backgroundColor: theme.colors.surface,
            fontFamily: resolveFontFamily('regular'),
          },
        ]}
        value={value}
      />
    </View>
  );
}

function Choice({
  label,
  on,
  onPress,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: on ? theme.colors.primary : theme.colors.surface,
          borderColor: on ? theme.colors.primary : theme.colors.border,
        },
      ]}>
      <AppText
        color={on ? 'inverse' : 'secondary'}
        variant="caption"
        weight="semibold">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: vs(8),
    marginBottom: vs(14),
  },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    minHeight: ms(46),
    paddingHorizontal: s(12),
    paddingVertical: vs(10),
    fontSize: ms(15),
  },
  area: {
    minHeight: ms(96),
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    marginBottom: vs(10),
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: s(8),
    marginTop: vs(8),
    marginBottom: vs(14),
  },
  chip: {
    minHeight: ms(36),
    paddingHorizontal: s(12),
    borderRadius: ms(999),
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
