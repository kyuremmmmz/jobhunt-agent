import { describe, expect, it } from 'vitest';
import { isThreadGoneError } from './isThreadGoneError';

describe('isThreadGoneError', () => {
  it('is true for the 404 body the chat route sends', () => {
    expect(isThreadGoneError(new Error('{"error":"Not found"}'))).toBe(true);
  });

  it('is false for other errors', () => {
    expect(isThreadGoneError(new Error('NO_MODEL_KEY'))).toBe(false);
    expect(isThreadGoneError(new Error('{"code":"INVALID_INPUT"}'))).toBe(false);
  });
});
