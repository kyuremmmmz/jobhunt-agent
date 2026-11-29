import { describe, expect, it } from 'vitest';
import type { ApplicationDetail } from '../model/types';
import { withChecklistItemDone, withStage, withoutApplication } from './applyApplicationChange';

type ListResult =
  | { ok: true; data: ApplicationDetail[] }
  | { ok: false; error: string };

function application(id: string): ApplicationDetail {
  return {
    id,
    role: 'Frontend Engineer',
    company: 'Acme',
    stage: 'SAVED',
    appliedAt: null,
    nextAction: null,
    interview: null,
    checklist: [
      { id: 'resume', label: 'Tailor resume', done: false },
      { id: 'cover', label: 'Write cover letter', done: false },
    ],
    timeline: [],
  };
}

function okList(): ListResult {
  return { ok: true, data: [application('a'), application('b')] };
}

describe('withStage', () => {
  it('moves only the targeted application', () => {
    const next = withStage(okList(), 'b', 'APPLIED');

    expect(next.ok && next.data.map((item) => item.stage)).toEqual(['SAVED', 'APPLIED']);
  });

  it('leaves an error result untouched', () => {
    const failed: ListResult = { ok: false, error: 'UNAUTHENTICATED' };

    expect(withStage(failed, 'a', 'APPLIED')).toBe(failed);
  });
});

describe('withChecklistItemDone', () => {
  it('ticks one item on one application', () => {
    const next = withChecklistItemDone(okList(), 'a', 'cover', true);

    expect(next.ok && next.data[0].checklist.map((item) => item.done)).toEqual([false, true]);
    expect(next.ok && next.data[1].checklist.map((item) => item.done)).toEqual([false, false]);
  });
});

describe('withoutApplication', () => {
  it('drops the targeted application', () => {
    const next = withoutApplication(okList(), 'a');

    expect(next.ok && next.data.map((item) => item.id)).toEqual(['b']);
  });
});
