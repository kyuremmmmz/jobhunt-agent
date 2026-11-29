import { describe, expect, it } from 'vitest';
import { chatErrorText, type ChatErrorView } from './chatErrorText';

const PROVIDER = 'Google Gemini';

type Case = {
  code: string;
  expected: ChatErrorView;
};

// Copy from the spec's "Errors and fallbacks" table, plus the controller's rulings for the guard block and Clerk.
const CASES: Case[] = [
  {
    code: 'NO_MODEL_KEY',
    expected: {
      text: 'Add your AI key in Settings to start chatting',
      showRetry: false,
      showSettingsLink: true,
    },
  },
  {
    code: 'MODEL_KEY_REJECTED',
    expected: {
      text: 'Your AI key was rejected. Update it in Settings.',
      showRetry: false,
      showSettingsLink: true,
    },
  },
  {
    code: 'MODEL_RATE_LIMITED',
    expected: {
      text: "Google Gemini says you're out of quota or sending too fast. Check your plan or try again later.",
      showRetry: true,
      showSettingsLink: false,
    },
  },
  {
    code: 'MODEL_UNAVAILABLE',
    expected: {
      text: "Google Gemini didn't respond. Try again.",
      showRetry: true,
      showSettingsLink: false,
    },
  },
  {
    code: 'KEY_STORE_UNAVAILABLE',
    expected: {
      text: "Couldn't load your AI key. Try again.",
      showRetry: true,
      showSettingsLink: false,
    },
  },
  {
    code: 'PROMPT_INJECTION_BLOCKED',
    expected: {
      text: "That message looked like an attempt to change the assistant's instructions, so it wasn't sent. Rephrase it and try again.",
      showRetry: false,
      showSettingsLink: false,
    },
  },
  {
    code: 'APPROVAL_NOT_FOUND',
    expected: {
      text: 'That request is no longer waiting for an answer. Ask again if you still want it.',
      showRetry: false,
      showSettingsLink: false,
    },
  },
];

describe('chatErrorText', () => {
  it.each(CASES)('$code → spec copy', ({ code, expected }) => {
    expect(chatErrorText(code, PROVIDER)).toEqual(expected);
  });

  it('names the provider it is given', () => {
    expect(chatErrorText('MODEL_UNAVAILABLE', 'OpenAI').text).toBe("OpenAI didn't respond. Try again.");
  });

  it('falls back to the generic message with Retry for an unknown code', () => {
    expect(chatErrorText('Failed to fetch', PROVIDER)).toEqual({
      text: "The assistant couldn't respond. Your message was kept.",
      showRetry: true,
      showSettingsLink: false,
    });
  });
});
