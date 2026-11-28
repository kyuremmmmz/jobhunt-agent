import { describe, expect, it } from 'vitest';
import { decideAccess } from './decideAccess';

const userId = 'user_123';

describe('decideAccess', () => {
  it('allows a signed-in user on pages and api routes', () => {
    expect(decideAccess({ path: '/dashboard', userId })).toBe('allow');
    expect(decideAccess({ path: '/api/chat', userId })).toBe('allow');
  });

  it('sends signed-out page requests to sign-in', () => {
    expect(decideAccess({ path: '/dashboard', userId: null })).toBe('sign-in');
    expect(decideAccess({ path: '/dashboard', userId: undefined })).toBe('sign-in');
  });

  it('answers signed-out api requests with unauthorized', () => {
    expect(decideAccess({ path: '/api/agents', userId: null })).toBe('unauthorized');
  });

  it('keeps sign-in and its subpaths public', () => {
    expect(decideAccess({ path: '/sign-in', userId: null })).toBe('allow');
    expect(decideAccess({ path: '/sign-in/factor-one', userId: null })).toBe('allow');
    expect(decideAccess({ path: '/sign-in/', userId: null })).toBe('allow');
  });

  it('does not treat lookalike paths as public', () => {
    expect(decideAccess({ path: '/sign-injection', userId: null })).toBe('sign-in');
  });

  it('treats /api and /api/ as api routes when signed out', () => {
    expect(decideAccess({ path: '/api', userId: null })).toBe('unauthorized');
    expect(decideAccess({ path: '/api/', userId: null })).toBe('unauthorized');
  });
});
