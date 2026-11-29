import { describe, expect, it } from 'vitest';
import type { ThreadSummary } from '../../../entities/chat-thread/model/types';
import { pickThread } from './pickThread';

const NEWEST: ThreadSummary = { id: 'b', title: 'Newest', updatedAt: 20 };
const OLDER: ThreadSummary = { id: 'a', title: 'Older', updatedAt: 10 };
const THREADS = [NEWEST, OLDER];

describe('pickThread', () => {
  it('keeps the requested thread when it is listed', () => {
    expect(pickThread('a', THREADS)).toBe('a');
  });

  it('falls back to the newest when the requested thread is not listed', () => {
    expect(pickThread('gone', THREADS)).toBe('b');
  });

  it('opens the newest when nothing is requested', () => {
    expect(pickThread(null, THREADS)).toBe('b');
  });

  it('is null (an empty new chat) when there are no threads', () => {
    expect(pickThread('gone', [])).toBeNull();
    expect(pickThread(null, [])).toBeNull();
  });
});
