/**
 * Starter prompts for the empty mentor canvas.
 * Short, exam-grounded, one tap → send.
 */

export type MentorPrompt = {
  id: string;
  label: string;
  prompt: string;
};

export const MENTOR_PROMPTS: MentorPrompt[] = [
  {
    id: 'oir',
    label: 'OIR tips',
    prompt: 'Give me a 5-minute OIR warm-up plan for today.',
  },
  {
    id: 'ppdt',
    label: 'PPDT story',
    prompt: 'How should I structure a strong PPDT story under time pressure?',
  },
  {
    id: 'olq',
    label: 'OLQ examples',
    prompt: 'Help me write one real OLQ example from daily life for SSB.',
  },
  {
    id: 'pi',
    label: 'PI answers',
    prompt: 'How do I structure PI answers without sounding rehearsed?',
  },
  {
    id: 'wat',
    label: 'WAT practice',
    prompt: 'Give me 8 WAT words with short, officer-like responses.',
  },
  {
    id: 'plan',
    label: '7-day plan',
    prompt: 'Build a focused 7-day prep plan for my next SSB attempt.',
  },
];
