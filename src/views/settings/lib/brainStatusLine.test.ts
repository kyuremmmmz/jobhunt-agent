import { describe, expect, it } from 'vitest';
import { brainStatusLine } from './brainStatusLine';

const RETRY_TEXT = "Couldn't update the assistant's copy of your resume.";

describe('brainStatusLine', () => {
  it('offers Retry when the assistant copy could not be updated', () => {
    expect(brainStatusLine(true, { status: 'error' })).toEqual({ text: RETRY_TEXT, tone: 'error', showRetry: true });
  });

  it('offers Retry after a failed clear too, when no resume is left', () => {
    expect(brainStatusLine(false, { status: 'error' })).toEqual({ text: RETRY_TEXT, tone: 'error', showRetry: true });
  });

  it('says the assistant can read a ready resume', () => {
    expect(brainStatusLine(true, { status: 'ready', data: 'ready' })).toEqual({
      text: 'The assistant can read this',
      tone: 'muted',
      showRetry: false,
    });
  });

  it('asks for a PDF or DOCX when the file is unreadable', () => {
    expect(brainStatusLine(true, { status: 'ready', data: 'unreadable' })).toEqual({
      text: "Couldn't read this file; upload a PDF or DOCX so the assistant can use it.",
      tone: 'error',
      showRetry: false,
    });
  });

  it('shows nothing while loading, with no resume, or when the copy is missing', () => {
    expect(brainStatusLine(true, { status: 'loading' })).toBeNull();
    expect(brainStatusLine(false, { status: 'ready', data: 'ready' })).toBeNull();
    expect(brainStatusLine(true, { status: 'ready', data: 'missing' })).toBeNull();
  });
});
