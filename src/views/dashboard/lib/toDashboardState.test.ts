import { describe, expect, it } from 'vitest';
import type { DashboardData, DashboardQueryResult } from '../model/types';
import { toDashboardState } from './toDashboardState';

const data: DashboardData = {
  stats: {
    matchesToReview: 0,
    newMatchesToday: 0,
    applications: 0,
    activeApplications: 0,
    interviews: 0,
    savedJobs: 0,
    savedJobsExpiring: 0,
  },
  topMatches: [],
  interviews: [],
  applications: [],
};

describe('toDashboardState', () => {
  it('maps undefined to loading', () => {
    expect(toDashboardState(undefined)).toEqual({ status: 'loading' });
  });

  it('maps an unauthenticated result to error', () => {
    const result: DashboardQueryResult = { ok: false, error: 'UNAUTHENTICATED' };
    expect(toDashboardState(result)).toEqual({ status: 'error' });
  });

  it('maps an ok result to ready with its data', () => {
    expect(toDashboardState({ ok: true, data })).toEqual({ status: 'ready', data });
  });
});
