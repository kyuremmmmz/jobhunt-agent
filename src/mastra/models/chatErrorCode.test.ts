import { describe, expect, it } from 'vitest';
import { isChatErrorCode, toChatErrorCode, type ChatErrorCode } from './chatErrorCode';

const CODES: ChatErrorCode[] = ['MODEL_KEY_REJECTED', 'MODEL_RATE_LIMITED', 'MODEL_UNAVAILABLE'];

describe('toChatErrorCode', () => {
  it.each([
    [{ statusCode: 401 }, 'MODEL_KEY_REJECTED'],
    [{ statusCode: 403 }, 'MODEL_KEY_REJECTED'],
    [{ statusCode: 429 }, 'MODEL_RATE_LIMITED'],
    [{ statusCode: 500 }, 'MODEL_UNAVAILABLE'],
    [{ statusCode: 400 }, 'MODEL_UNAVAILABLE'],
    [new Error('x'), 'MODEL_UNAVAILABLE'],
    ['plain string', 'MODEL_UNAVAILABLE'],
    [null, 'MODEL_UNAVAILABLE'],
  ])('maps %o to %s', (error, expected) => {
    expect(toChatErrorCode(error)).toBe(expected);
  });

  it('reads the status from the cause chain', () => {
    const error = Object.assign(new Error('wrapped'), { cause: { lastError: { status: 429 } } });
    expect(toChatErrorCode(error)).toBe('MODEL_RATE_LIMITED');
  });

  it('treats a Google 400 API_KEY_INVALID as a rejected key, even deep in the chain', () => {
    const google400 = {
      statusCode: 400,
      responseBody: '{"error":{"status":"INVALID_ARGUMENT","details":[{"reason":"API_KEY_INVALID"}]}}',
    };
    expect(toChatErrorCode(google400)).toBe('MODEL_KEY_REJECTED');
    expect(toChatErrorCode({ message: 'outer', cause: google400 })).toBe('MODEL_KEY_REJECTED');
  });

  it('always returns one of the three codes, never the input message', () => {
    const secretish = new Error('provider said: key sk-abc123 is bad');
    const code = toChatErrorCode(secretish);
    expect(CODES).toContain(code);
    expect(code).not.toContain('sk-abc123');
  });
});

describe('isChatErrorCode', () => {
  it('accepts each of the three codes', () => {
    CODES.forEach((code) => expect(isChatErrorCode(code)).toBe(true));
  });

  it('rejects other strings', () => {
    expect(isChatErrorCode('NO_MODEL_KEY')).toBe(false);
    expect(isChatErrorCode('Prompt injection detection failed')).toBe(false);
    expect(isChatErrorCode('')).toBe(false);
  });
});
