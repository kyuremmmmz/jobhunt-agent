import { describe, expect, it } from 'vitest';
import { toAddKeyOutcome } from './toAddKeyOutcome';

// Status + code pairs from POST /api/model-keys.
describe('toAddKeyOutcome', () => {
  it.each([
    [201, undefined, 'saved'],
    [422, 'KEY_REJECTED', 'rejected'],
    [400, 'DUPLICATE_PROVIDER', 'duplicate'],
    [400, 'LIMIT_REACHED', 'limit'],
    [400, 'INVALID_INPUT', 'failed'],
    [503, 'KEY_CHECK_UNAVAILABLE', 'failed'],
    [503, 'KEY_STORE_UNAVAILABLE', 'failed'],
    [500, undefined, 'failed'],
  ] as const)('%i %s → %s', (status, code, expected) => {
    expect(toAddKeyOutcome(status, code)).toBe(expected);
  });
});
