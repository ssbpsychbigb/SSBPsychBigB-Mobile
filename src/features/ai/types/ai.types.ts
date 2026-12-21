/**
 * AI mentor lite — same contract as web `/ai/*`.
 */

export type AiStatus = {
  live: boolean;
  provider: string;
  model: string | null;
  message: string;
};

export type AiChatReply = {
  live: boolean;
  reply: string;
  error?: boolean;
};

export type MentorRole = 'user' | 'mentor';

export type MentorMessage = {
  id: string;
  role: MentorRole;
  text: string;
  createdAt: number;
};
