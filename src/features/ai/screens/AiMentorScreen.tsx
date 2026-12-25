/**
 * Defence AI Mentor — center-tab chat (ChatGPT-clean).
 * API: GET /ai/status · GET /ai/mentor/suggestions · POST /ai/mentor/chat
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { SquarePen } from 'lucide-react-native';

import type { AppTabParamList } from '@/app/navigation/types';
import { JoinToContinueSheet } from '@/features/auth/components/JoinToContinueSheet';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { MentorBubble } from '@/features/ai/components/MentorBubble';
import { MentorComposer } from '@/features/ai/components/MentorComposer';
import { MentorEmptyState } from '@/features/ai/components/MentorEmptyState';
import { MentorSuggestionChips } from '@/features/ai/components/MentorSuggestionChips';
import { MentorTypingDots } from '@/features/ai/components/MentorTypingDots';
import {
  useAiMentorChatMutation,
  useAiStatusQuery,
  useMentorSuggestionsQuery,
} from '@/features/ai/hooks/useAiQueries';
import type { MentorPrompt } from '@/features/ai/lib/mentor-prompts';
import {
  mentorExamQuery,
  mentorWelcomeLine,
} from '@/features/ai/lib/mentor-welcome';
import type { MentorMessage, MentorSuggestion } from '@/features/ai/types/ai.types';
import { ms, s, vs } from '@/shared/lib/responsive';
import { useTheme } from '@/shared/theme';
import { AppText, Screen, ScreenHeader, Spinner } from '@/shared/ui';
import { showErrorToast, showToast } from '@/shared/ui/toast';

type Props = BottomTabScreenProps<AppTabParamList, 'mentor'>;

function nextId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Tab home for Mentor — minimal chrome, chat-first, always one FAB away.
 */
export function AiMentorScreen({ route }: Props) {
  const theme = useTheme();
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.accessToken);
  const isAuthed = Boolean(token && user);
  const listRef = useRef<FlatList<MentorMessage>>(null);

  const [draft, setDraft] = useState('');
  const [messages, setMessages] = useState<MentorMessage[]>([]);
  const [followUps, setFollowUps] = useState<MentorSuggestion[]>([]);
  const [gateOpen, setGateOpen] = useState(false);
  const initialPrompt = route.params?.initialPrompt?.trim();
  const courseId = route.params?.courseId?.trim();
  const courseTitle = route.params?.courseTitle?.trim();
  const nonce = route.params?.nonce;
  const bootKey = `${nonce || ''}:${courseId || ''}:${initialPrompt || ''}`;
  const bootPromptUsed = useRef<string | null>(null);

  const statusQuery = useAiStatusQuery(true);
  const exam = mentorExamQuery(user);
  const suggestionsQuery = useMentorSuggestionsQuery(exam, isAuthed);
  const chatMutation = useAiMentorChatMutation();

  const firstName = user?.fullName?.trim().split(/\s+/)[0];
  const live = statusQuery.data?.live;
  const busy = chatMutation.isPending;
  const serverSuggestions = suggestionsQuery.data?.items ?? [];
  const useLocalPrompts =
    !isAuthed || suggestionsQuery.isError || (!suggestionsQuery.isPending && serverSuggestions.length === 0);

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToEnd({ animated: true });
    });
  }, []);

  const sendMessage = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busy) {
        return;
      }
      if (!isAuthed) {
        setGateOpen(true);
        return;
      }

      setFollowUps([]);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId('u'),
          role: 'user',
          text,
          createdAt: Date.now(),
        },
      ]);
      setDraft('');
      scrollToEnd();

      try {
        const result = await chatMutation.mutateAsync({
          message: text,
          courseId: courseId || undefined,
          examGoals: user?.examGoals,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: nextId('m'),
            role: 'mentor',
            text: result.reply,
            createdAt: Date.now(),
          },
        ]);
        setFollowUps(result.suggestions ?? []);
        scrollToEnd();
      } catch (error) {
        showErrorToast(error, 'Could not reach the mentor.', 'Mentor');
        setMessages((prev) => [
          ...prev,
          {
            id: nextId('m'),
            role: 'mentor',
            text: 'I could not reach the mentor just now. Check your connection and try again.',
            createdAt: Date.now(),
          },
        ]);
        scrollToEnd();
      }
    },
    [busy, chatMutation, courseId, isAuthed, scrollToEnd, user?.examGoals],
  );

  useEffect(() => {
    if (!courseId && !initialPrompt) {
      return;
    }
    if (bootPromptUsed.current === bootKey) {
      return;
    }
    bootPromptUsed.current = bootKey;
    setMessages([]);
    setFollowUps([]);
    setDraft('');
    if (initialPrompt) {
      void sendMessage(initialPrompt);
    }
  }, [bootKey, courseId, initialPrompt, sendMessage]);

  const clearChat = () => {
    if (!messages.length && !followUps.length) {
      return;
    }
    setMessages([]);
    setFollowUps([]);
    showToast.info('New chat', 'Ask a fresh question.');
  };

  const empty = messages.length === 0 && !busy;
  const firstNameSafe = firstName && firstName.length > 1 ? firstName : undefined;
  const subtitle = courseTitle
    ? `Asking about ${courseTitle}`
    : live
      ? 'Live defence coach'
      : 'Defence prep · demo until API key';

  return (
    <Screen
      contentStyle={styles.shell}
      padded={false}
      safeBottom={false}
      style={{ backgroundColor: theme.colors.background }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
        style={styles.flex}>
        <ScreenHeader>
          <View style={styles.titles}>
            <AppText numberOfLines={1} variant="subtitle" weight="bold">
              Mentor
            </AppText>
            <AppText color="muted" numberOfLines={1} variant="caption">
              {subtitle}
            </AppText>
          </View>
          {messages.length ? (
            <Pressable
              accessibilityLabel="New chat"
              accessibilityRole="button"
              hitSlop={ms(8)}
              onPress={clearChat}
              style={({ pressed }) => [
                styles.newChat,
                {
                  borderColor: theme.colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <SquarePen color={theme.colors.text} size={ms(18)} strokeWidth={2} />
            </Pressable>
          ) : (
            <View style={styles.newChatSpacer} />
          )}
        </ScreenHeader>

        <View style={styles.flex}>
          {statusQuery.isLoading && empty ? (
            <Spinner fullScreen label="Opening mentor" />
          ) : empty ? (
            <ScrollView
              contentContainerStyle={styles.emptyScroll}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}>
              {suggestionsQuery.isPending && isAuthed ? (
                <Spinner label="Loading questions" />
              ) : (
                <MentorEmptyState
                  disabled={busy}
                  firstName={firstNameSafe}
                  onPickPrompt={(prompt: MentorPrompt) => {
                    void sendMessage(prompt.prompt);
                  }}
                  onPickQuestion={(question) => {
                    void sendMessage(question);
                  }}
                  suggestions={serverSuggestions}
                  useLocalPrompts={useLocalPrompts}
                  welcome={mentorWelcomeLine(user)}
                />
              )}
            </ScrollView>
          ) : (
            <FlatList
              contentContainerStyle={styles.list}
              data={messages}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              onContentSizeChange={scrollToEnd}
              ref={listRef}
              renderItem={({ item, index }) => (
                <MentorBubble index={index} message={item} />
              )}
              showsVerticalScrollIndicator={false}
              style={styles.flex}
              ListFooterComponent={
                busy ? (
                  <MentorTypingDots />
                ) : followUps.length ? (
                  <View style={styles.followUps}>
                    <AppText color="muted" variant="caption" weight="semibold">
                      FOLLOW UP
                    </AppText>
                    <MentorSuggestionChips
                      items={followUps.slice(0, 4)}
                      onPick={(question) => {
                        void sendMessage(question);
                      }}
                    />
                  </View>
                ) : null
              }
            />
          )}
        </View>

        <MentorComposer
          busy={busy}
          onChange={setDraft}
          onSend={() => void sendMessage(draft)}
          value={draft}
        />
      </KeyboardAvoidingView>

      <JoinToContinueSheet
        message="Sign in to ask Mentor about the subjects saved on your profile."
        onClose={() => setGateOpen(false)}
        title="Join to ask Mentor"
        visible={gateOpen}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  titles: {
    flex: 1,
    minWidth: 0,
  },
  newChat: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: ms(8),
  },
  newChatSpacer: {
    width: ms(40),
    marginLeft: ms(8),
  },
  emptyScroll: {
    flexGrow: 1,
    paddingBottom: vs(36),
  },
  list: {
    paddingTop: vs(12),
    paddingBottom: vs(28),
    flexGrow: 1,
  },
  followUps: {
    paddingHorizontal: s(16),
    paddingTop: vs(4),
    paddingBottom: vs(16),
    gap: vs(8),
  },
});
