import { describe, expect, it } from 'vitest';
import { decideAccess } from './decideAccess';

const ownerId = 'user_owner';

describe('decideAccess', () => {
  it('allows the owner on pages and api routes', () => {
    expect(decideAccess({ path: '/dashboard', userId: ownerId, ownerId })).toBe('allow');
    expect(decideAccess({ path: '/api/chat', userId: ownerId, ownerId })).toBe('allow');
  });

  it('sends signed-out page requests to sign-in', () => {
    expect(decideAccess({ path: '/dashboard', userId: null, ownerId })).toBe('sign-in');
  });

  it('answers signed-out api requests with unauthorized', () => {
    expect(decideAccess({ path: '/api/agents', userId: null, ownerId })).toBe('unauthorized');
  });

  it('forbids a signed-in user who is not the owner', () => {
    expect(decideAccess({ path: '/dashboard', userId: 'user_other', ownerId })).toBe('forbidden');
    expect(decideAccess({ path: '/api/chat', userId: 'user_other', ownerId })).toBe('forbidden');
  });

  it('fails closed when the owner id is unset', () => {
    expect(decideAccess({ path: '/dashboard', userId: ownerId, ownerId: undefined })).toBe('forbidden');
    expect(decideAccess({ path: '/dashboard', userId: ownerId, ownerId: '' })).toBe('forbidden');
  });

  it('keeps sign-in and its subpaths public', () => {
    expect(decideAccess({ path: '/sign-in', userId: null, ownerId })).toBe('allow');
    expect(decideAccess({ path: '/sign-in/factor-one', userId: null, ownerId })).toBe('allow');
  });

  it('does not treat lookalike paths as public', () => {
    expect(decideAccess({ path: '/sign-injection', userId: null, ownerId })).toBe('sign-in');
  });

  it('treats /api and /api/ as api routes when signed out', () => {
    expect(decideAccess({ path: '/api', userId: null, ownerId })).toBe('unauthorized');
    expect(decideAccess({ path: '/api/', userId: null, ownerId })).toBe('unauthorized');
  });

  it('allows a signed-out /sign-in/', () => {
    expect(decideAccess({ path: '/sign-in/', userId: null, ownerId })).toBe('allow');
  });

  it('answers signed-out api requests with unauthorized when owner is unset', () => {
    expect(decideAccess({ path: '/api/chat', userId: null, ownerId: undefined })).toBe('unauthorized');
  });
});
