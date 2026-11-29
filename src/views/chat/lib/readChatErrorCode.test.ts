import { describe, expect, it } from 'vitest';
import { readChatErrorCode } from './readChatErrorCode';

// Shaped like the AI SDK's APICallError that DefaultChatTransport throws on a non-2xx response.
function httpError(status: number, body: string): Error {
  return Object.assign(new Error(body), { statusCode: status, responseBody: body });
}

describe('readChatErrorCode', () => {
  it('reads the code from a 409 response body', () => {
    expect(readChatErrorCode(httpError(409, '{"code":"NO_MODEL_KEY"}'))).toBe('NO_MODEL_KEY');
  });

  it('reads the code from a 503 response body', () => {
    expect(readChatErrorCode(httpError(503, '{"code":"KEY_STORE_UNAVAILABLE"}'))).toBe('KEY_STORE_UNAVAILABLE');
  });

  it('reads the code from a 404 answer to a stale approval', () => {
    expect(readChatErrorCode(httpError(404, '{"code":"APPROVAL_NOT_FOUND"}'))).toBe('APPROVAL_NOT_FOUND');
  });

  it('uses the message of a stream error part, which is the code itself', () => {
    expect(readChatErrorCode(new Error('MODEL_RATE_LIMITED'))).toBe('MODEL_RATE_LIMITED');
  });

  it('returns an empty code for a response body that is not our JSON', () => {
    expect(readChatErrorCode(httpError(500, 'Internal Server Error'))).toBe('');
    expect(readChatErrorCode(httpError(500, '{"error":"x"}'))).toBe('');
  });

  it('passes any other message through (chatErrorText shows it as unknown)', () => {
    expect(readChatErrorCode(new TypeError('Failed to fetch'))).toBe('Failed to fetch');
  });
});
