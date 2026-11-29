import { describe, expect, it } from 'vitest';
import { formatLoadedCount } from './formatLoadedCount';
import { initialTab } from './initialTab';

describe('formatLoadedCount', () => {
  it('adds "+" while more pages exist', () => {
    expect(formatLoadedCount(25, false)).toBe('25+');
  });

  it('shows the plain count once everything is loaded', () => {
    expect(formatLoadedCount(71, true)).toBe('71');
    expect(formatLoadedCount(0, true)).toBe('0');
  });
});

describe('initialTab', () => {
  it('opens Matches when a match is linked', () => {
    expect(initialTab('m2')).toBe('all');
  });

  it('opens New postings otherwise', () => {
    expect(initialTab(null)).toBe('postings');
  });
});
