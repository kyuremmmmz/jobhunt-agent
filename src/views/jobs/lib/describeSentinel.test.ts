import { describe, expect, it } from 'vitest';
import { describeSentinel } from './describeSentinel';

describe('describeSentinel', () => {
  it('offers Load more when another page exists', () => {
    expect(describeSentinel('CanLoadMore', 25)).toEqual({
      button: { label: 'Load more', isBusy: false },
      endText: null,
    });
  });

  // The same button stays mounted while loading, so keyboard focus is kept.
  it('keeps the button, busy, while the next page loads', () => {
    expect(describeSentinel('LoadingMore', 25)).toEqual({
      button: { label: 'Loading more…', isBusy: true },
      endText: null,
    });
  });

  it('shows the end text once everything is loaded', () => {
    expect(describeSentinel('Exhausted', 71)).toEqual({
      button: null,
      endText: "That's everything from the last 30 days.",
    });
  });

  it('shows nothing when there are no postings at all', () => {
    expect(describeSentinel('Exhausted', 0)).toEqual({
      button: null,
      endText: null,
    });
  });
});
