/**
 * AI mentor lite — same contract as web `/ai/*`.
 */

export type AiStatus = {
  live: boolean;
  provider: string;
  model: string | null;
  message: string;
};

export type MentorSuggestion = {
  id: string;
  exam: string;
  question: string;
};

export type AiChatReply = {
  live: boolean;
  reply: string;
  error?: boolean;
  suggestions?: MentorSuggestion[];
};

export type MentorRole = 'user' | 'mentor';

export type MentorMessage = {
  id: string;
  role: MentorRole;
  text: string;
  createdAt: number;
};
