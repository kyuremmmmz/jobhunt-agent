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
    newPostingsToday: 0,
  },
  topMatches: [],
  interviews: [],
  applications: [],
  latestPostings: [],
};

const authed = { isLoading: false, isAuthenticated: true };

describe('toDashboardState', () => {
  it('is loading while Convex auth loads', () => {
    expect(toDashboardState({ isLoading: true, isAuthenticated: false }, undefined)).toEqual({ status: 'loading' });
  });

  it('is an error when auth finished and the user is not authenticated', () => {
    expect(toDashboardState({ isLoading: false, isAuthenticated: false }, undefined)).toEqual({ status: 'error' });
  });

  it('is loading when authenticated and the query is pending', () => {
    expect(toDashboardState(authed, undefined)).toEqual({ status: 'loading' });
  });

  it('maps an ok:false result to error', () => {
    const result: DashboardQueryResult = { ok: false, error: 'UNAUTHENTICATED' };
    expect(toDashboardState(authed, result)).toEqual({ status: 'error' });
  });

  it('maps an ok result to ready with its data', () => {
    expect(toDashboardState(authed, { ok: true, data })).toEqual({ status: 'ready', data });
  });
});
