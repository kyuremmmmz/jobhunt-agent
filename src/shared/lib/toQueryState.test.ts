import { describe, expect, it } from 'vitest';
import { toQueryState } from './toQueryState';

const SIGNED_IN = {
  isLoading: false,
  isAuthenticated: true,
};

describe('toQueryState', () => {
  it('is loading while auth loads', () => {
    expect(toQueryState({ isLoading: true, isAuthenticated: false }, undefined)).toEqual({ status: 'loading' });
  });

  it('is an error when auth finished but failed', () => {
    expect(toQueryState({ isLoading: false, isAuthenticated: false }, undefined)).toEqual({ status: 'error' });
  });

  it('is loading while the query runs', () => {
    expect(toQueryState(SIGNED_IN, undefined)).toEqual({ status: 'loading' });
  });

  it('is an error when the query returns an error result', () => {
    expect(toQueryState(SIGNED_IN, { ok: false, error: 'UNAUTHENTICATED' })).toEqual({ status: 'error' });
  });

  it('is ready with the data on success', () => {
    expect(toQueryState(SIGNED_IN, { ok: true, data: [1, 2] })).toEqual({ status: 'ready', data: [1, 2] });
  });
});
