import type { BrainResumeState } from '@/entities/settings';

export type BrainStatusTone = 'muted' | 'error';

/** The line under the resume row about the assistant's copy of it. */
export type BrainStatusLineView = {
  text: string;
  tone: BrainStatusTone;
  /** Re-sends the file to the assistant; the upload or removal itself already went through. */
  showRetry: boolean;
};

const READABLE_TEXT = 'The assistant can read this';
const UNREADABLE_TEXT = "Couldn't read this file; upload a PDF or DOCX so the assistant can use it.";
const SYNC_FAILED_TEXT = "Couldn't update the assistant's copy of your resume.";

/** What to show for the assistant's copy; null when there is nothing to say. */
export function brainStatusLine(hasResume: boolean, state: BrainResumeState): BrainStatusLineView | null {
  // A failed sync after a removal matters too: the assistant may still hold the old text.
  if (state.status === 'error') return { text: SYNC_FAILED_TEXT, tone: 'error', showRetry: true };
  if (!hasResume || state.status !== 'ready') return null;
  if (state.data === 'ready') return { text: READABLE_TEXT, tone: 'muted', showRetry: false };
  if (state.data === 'unreadable') return { text: UNREADABLE_TEXT, tone: 'error', showRetry: false };
  return null;
}
