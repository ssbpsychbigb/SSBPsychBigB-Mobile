/**
 * Compact Ask Mentor box on course detail. Opens the center Mentor tab.
 */

import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Sparkles } from 'lucide-react-native';

import type { RootStackParamList } from '@/app/navigation/types';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { resolveFontFamily } from '@/shared/constants/fonts';
import { fontSize, ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText } from '@/shared/ui';

export type CourseAskMentorCardProps = {
  courseId: string;
  courseTitle: string;
};

export function CourseAskMentorCard({
  courseId,
  courseTitle,
}: CourseAskMentorCardProps) {
  const theme = useTheme();
  const token = useAuthStore((state) => state.accessToken);
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [draft, setDraft] = useState('');

  const openMentor = (question?: string) => {
    navigation.navigate('App', {
      screen: 'mentor',
      params: {
        courseId,
        courseTitle,
        initialPrompt: question?.trim() || undefined,
        nonce: Date.now(),
      },
    });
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
      <View style={styles.head}>
        <View style={[styles.mark, { backgroundColor: theme.colors.primaryMuted }]}>
          <Sparkles color={theme.colors.primary} size={ms(16)} strokeWidth={2.2} />
        </View>
        <View style={styles.headCopy}>
          <AppText variant="label" weight="bold">
            Ask Mentor
          </AppText>
          <AppText color="muted" numberOfLines={2} variant="caption">
            Questions about {courseTitle} open in Mentor.
          </AppText>
        </View>
      </View>

      <View
        style={[
          styles.field,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}>
        <TextInput
          accessibilityLabel="Ask Mentor about this course"
          onChangeText={setDraft}
          placeholder="Ask about this course"
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.input,
            {
              color: theme.colors.text,
              fontFamily: resolveFontFamily('regular'),
            },
          ]}
          value={draft}
        />
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          onPress={() => openMentor()}
          style={({ pressed }) => [
            styles.secondary,
            {
              borderColor: theme.colors.border,
              opacity: pressed ? 0.88 : 1,
            },
          ]}>
          <AppText variant="caption" weight="semibold">
            Open Mentor
          </AppText>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => openMentor(draft || `Help me study ${courseTitle}.`)}
          style={({ pressed }) => [
            styles.primary,
            {
              backgroundColor: theme.colors.primary,
              opacity: pressed ? 0.9 : 1,
            },
          ]}>
          <AppText color="inverse" variant="caption" weight="semibold">
            {token ? 'Ask' : 'Sign in to ask'}
          </AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: vs(14),
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(16),
    padding: ms(14),
    gap: vs(10),
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: s(10),
  },
  mark: {
    width: ms(36),
    height: ms(36),
    borderRadius: ms(12),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  headCopy: {
    flex: 1,
    minWidth: 0,
    gap: vs(2),
  },
  field: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: ms(14),
    paddingHorizontal: s(12),
    minHeight: vs(44),
    justifyContent: 'center',
  },
  input: {
    fontSize: fontSize(14),
    paddingVertical: vs(8),
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: s(8),
  },
  secondary: {
    borderWidth: 1,
    borderRadius: ms(999),
    paddingHorizontal: s(14),
    minHeight: ms(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    borderRadius: ms(999),
    paddingHorizontal: s(16),
    minHeight: ms(40),
    alignItems: 'center',
    justifyContent: 'center',
  },
});
