import { describe, expect, it } from 'vitest';
import type { QueryResult } from '@/shared/model/queryState';
import type { JobMatch } from '../model/types';
import { withSavedFlag, withoutMatch } from './applyMatchChange';

function match(id: string, saved: boolean): JobMatch {
  return {
    id,
    title: 'Frontend Engineer',
    company: 'Acme',
    workArrangement: 'Remote',
    salary: null,
    employmentType: 'Full-time',
    matchScore: 80,
    eligibility: 'ELIGIBLE',
    confidence: 'HIGH',
    summary: '',
    reasoning: '',
    criteria: {
      skills: null,
      experience: null,
      salary: null,
      workArrangement: null,
      careerAlignment: null,
    },
    matchedSkills: [],
    missingRequiredSkills: [],
    missingPreferredSkills: [],
    saved,
  };
}

describe('withSavedFlag', () => {
  it('flips only the targeted match', () => {
    const list: QueryResult<JobMatch[]> = { ok: true, data: [match('a', false), match('b', false)] };

    const next = withSavedFlag(list, 'b', true);

    expect(next.ok && next.data.map((item) => item.saved)).toEqual([false, true]);
  });

  it('leaves an error result untouched', () => {
    const list: QueryResult<JobMatch[]> = { ok: false, error: 'UNAUTHENTICATED' };

    expect(withSavedFlag(list, 'a', true)).toBe(list);
  });
});

describe('withoutMatch', () => {
  it('drops the targeted match', () => {
    const list: QueryResult<JobMatch[]> = { ok: true, data: [match('a', false), match('b', true)] };

    const next = withoutMatch(list, 'a');

    expect(next.ok && next.data.map((item) => item.id)).toEqual(['b']);
  });
});
