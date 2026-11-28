import { describe, expect, it } from 'vitest';
import { describeNewMatches } from './describeNewMatches';

describe('describeNewMatches', () => {
  it('says none when zero', () => {
    expect(describeNewMatches(0)).toBe('No new matches in the last 24 hours.');
  });
  it('uses singular for one', () => {
    expect(describeNewMatches(1)).toBe('Your agent found 1 new match in the last 24 hours.');
  });
  it('uses plural for many', () => {
    expect(describeNewMatches(2)).toBe('Your agent found 2 new matches in the last 24 hours.');
  });
});
