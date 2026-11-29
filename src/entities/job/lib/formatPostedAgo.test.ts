import { describe, expect, it } from 'vitest';
import { formatPostedAgo } from './formatPostedAgo';

const NOW = Date.UTC(2026, 10, 29, 12);
const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

describe('formatPostedAgo', () => {
  it('says "just now" under a minute', () => {
    expect(formatPostedAgo(NOW - 30_000, NOW)).toBe('just now');
  });

  it('counts whole minutes under an hour', () => {
    expect(formatPostedAgo(NOW - 5 * MINUTE, NOW)).toBe('5m ago');
  });

  it('counts whole hours under a day', () => {
    expect(formatPostedAgo(NOW - 3 * HOUR - 20 * MINUTE, NOW)).toBe('3h ago');
  });

  it('counts whole days after that', () => {
    expect(formatPostedAgo(NOW - 2 * DAY - 5 * HOUR, NOW)).toBe('2d ago');
  });

  it('treats a future time (clock skew) as "just now"', () => {
    expect(formatPostedAgo(NOW + 5 * MINUTE, NOW)).toBe('just now');
  });
});
