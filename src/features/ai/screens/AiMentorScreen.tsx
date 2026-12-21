/**
 * Defence AI Mentor — center-tab chat (ChatGPT-clean).
 * API: GET /ai/status · POST /ai/mentor/chat
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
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
import { MentorTypingDots } from '@/features/ai/components/MentorTypingDots';
import {
  useAiMentorChatMutation,
  useAiStatusQuery,
} from '@/features/ai/hooks/useAiQueries';
import type { MentorPrompt } from '@/features/ai/lib/mentor-prompts';
import type { MentorMessage } from '@/features/ai/types/ai.types';
import { ms, vs } from '@/shared/lib/responsive';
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
  const [gateOpen, setGateOpen] = useState(false);
  const initialPrompt = route.params?.initialPrompt?.trim();
  const bootPromptUsed = useRef(false);

  const statusQuery = useAiStatusQuery(true);
  const chatMutation = useAiMentorChatMutation();

  const firstName = user?.fullName?.trim().split(/\s+/)[0];
  const examGoal = user?.examGoal || user?.examGoals?.[0];
  const live = statusQuery.data?.live;
  const busy = chatMutation.isPending;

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
        const result = await chatMutation.mutateAsync({ message: text });
        setMessages((prev) => [
          ...prev,
          {
            id: nextId('m'),
            role: 'mentor',
            text: result.reply,
            createdAt: Date.now(),
          },
        ]);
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
    [busy, chatMutation, isAuthed, scrollToEnd],
  );

  useEffect(() => {
    if (!initialPrompt || bootPromptUsed.current) {
      return;
    }
    bootPromptUsed.current = true;
    void sendMessage(initialPrompt);
  }, [initialPrompt, sendMessage]);

  const clearChat = () => {
    if (!messages.length) {
      return;
    }
    setMessages([]);
    showToast.info('New chat', 'Ask a fresh question.');
  };

  const empty = messages.length === 0 && !busy;
  const firstNameSafe = firstName && firstName.length > 1 ? firstName : undefined;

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
              {live ? 'Live defence coach' : 'Defence prep · demo until API key'}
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
            <MentorEmptyState
              disabled={busy}
              examGoal={examGoal}
              firstName={firstNameSafe}
              onPickPrompt={(prompt: MentorPrompt) => {
                void sendMessage(prompt.prompt);
              }}
            />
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
              ListFooterComponent={busy ? <MentorTypingDots /> : null}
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
        message="Sign in to ask the defence mentor about NDA, CDS, AFCAT, and SSB."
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
  list: {
    paddingTop: vs(12),
    paddingBottom: vs(12),
    flexGrow: 1,
  },
});
