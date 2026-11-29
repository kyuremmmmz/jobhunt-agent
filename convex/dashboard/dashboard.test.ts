// @vitest-environment edge-runtime
import { convexTest } from 'convex-test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../_generated/api';
import schema from '../schema';
import type { Doc } from '../_generated/dataModel';

const modules = import.meta.glob('/convex/**/*.*s');
const DAY = 86_400_000;
const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 5, 15, 12);

type MatchSeed = { owner?: string; score?: number; company?: string | null; reviewedAt?: number | null; saved?: boolean; expiresAt?: number | null };

function matchRow(o: MatchSeed = {}): Omit<Doc<'jobMatches'>, '_id' | '_creationTime'> {
  const { owner = 'owner', score = 70, company = 'Acme', reviewedAt = null, saved = false, expiresAt = null } = o;
  return {
    ownerTokenIdentifier: owner,
    dedupeKey: `${owner}|${score}|${company}|${Math.random()}`,
    saved,
    reviewedAt,
    expiresAt,
    jobId: 'job-1',
    matchScore: score,
    eligibility: 'ELIGIBLE',
    recommendation: 'GOOD_MATCH',
    criteria: { skills: 80, experience: 70, salary: null, workArrangement: 100, careerAlignment: 60 },
    job: { title: 'Engineer', company, workArrangement: 'Remote', employmentType: 'Full-time', salary: null },
    matchedSkills: [],
    transferableSkills: [],
    missingRequiredSkills: [],
    missingPreferredSkills: [],
    eligibilityIssues: [],
    strengths: [],
    risks: [],
    applicationReadiness: {
      ready: true,
      experienceToEmphasize: [],
      projectsToHighlight: [],
      clarificationsNeeded: [],
      suggestedImprovements: [],
      questionsBeforeApplying: [],
    },
    reasoning: 'ok',
    confidence: 'HIGH',
  } as Omit<Doc<'jobMatches'>, '_id' | '_creationTime'>;
}

type AppSeed = { owner?: string; stage?: Doc<'applications'>['stage']; role?: string; startsAt?: string };

function appRow(o: AppSeed = {}): Omit<Doc<'applications'>, '_id' | '_creationTime'> {
  const { owner = 'owner', stage = 'APPLIED', role = 'Dev', startsAt } = o;
  return {
    ownerTokenIdentifier: owner,
    role,
    company: 'Acme',
    stage,
    appliedAt: null,
    nextAction: null,
    interview: startsAt
      ? { id: `i-${role}`, title: role, company: 'Acme', startsAt, endsAt: startsAt, timeZone: 'UTC', meetingUrl: 'https://x.test' }
      : null,
    checklist: [],
  };
}

async function seedPostings(t: ReturnType<typeof convexTest>, hoursAgo: number[]): Promise<void> {
  await t.run(async (ctx) => {
    for (const hours of hoursAgo) {
      await ctx.db.insert('jobPostings', {
        source: 'freehire',
        externalId: `posting-${hours}h`,
        title: `Posted ${hours}h ago`,
        company: 'Acme',
        location: null,
        countries: [],
        workMode: null,
        employmentType: null,
        skills: [],
        applyUrl: 'https://example.com/job',
        postedAt: NOW - hours * HOUR,
        firstSeenAt: NOW,
      });
    }
  });
}

afterEach(() => vi.useRealTimers());

async function dashboardFor(t: ReturnType<typeof convexTest>) {
  const res = await t.withIdentity({ tokenIdentifier: 'owner' }).query(api.dashboard.queries.get, { now: NOW });
  if (!res.ok) throw new Error(`expected ok, got ${res.error}`);
  return res.data;
}

describe('dashboard.get', () => {
  it('rejects unauthenticated reads', async () => {
    const t = convexTest(schema, modules);
    await expect(t.query(api.dashboard.queries.get, { now: NOW })).resolves.toEqual({ ok: false, error: 'UNAUTHENTICATED' });
  });

  it('returns zeros and empty lists for a new owner', async () => {
    const t = convexTest(schema, modules);
    const res = await dashboardFor(t);
    expect(res).toEqual({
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
    });
  });

  it("only counts the caller's rows", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert('jobMatches', matchRow({ owner: 'other', saved: true }));
      await ctx.db.insert('applications', appRow({ owner: 'other' }));
    });
    const res = await dashboardFor(t);
    expect(res.stats).toEqual({
      matchesToReview: 0,
      newMatchesToday: 0,
      applications: 0,
      activeApplications: 0,
      interviews: 0,
      savedJobs: 0,
      savedJobsExpiring: 0,
      newPostingsToday: 0,
    });
    expect(res.topMatches).toEqual([]);
    expect(res.applications).toEqual([]);
  });

  it('returns top 3 matches by score, null company as "Unknown company"', async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      for (const score of [50, 90, 70]) await ctx.db.insert('jobMatches', matchRow({ score }));
      await ctx.db.insert('jobMatches', matchRow({ score: 80, company: null }));
    });
    const res = await dashboardFor(t);
    expect(res.topMatches.map((m) => m.matchScore)).toEqual([90, 80, 70]);
    expect(res.topMatches[1]).toMatchObject({ company: 'Unknown company', workArrangement: 'Remote', salary: null, eligibility: 'ELIGIBLE' });
  });

  it('counts new today by creation time', async () => {
    vi.useFakeTimers();
    const t = convexTest(schema, modules);
    vi.setSystemTime(NOW - 25 * 3_600_000);
    await t.run((ctx) => ctx.db.insert('jobMatches', matchRow()));
    vi.setSystemTime(NOW);
    await t.run((ctx) => ctx.db.insert('jobMatches', matchRow({ score: 71 })));
    const res = await dashboardFor(t);
    expect(res.stats.newMatchesToday).toBe(1);
    expect(res.stats.matchesToReview).toBe(2);
  });

  it('counts saved and expiring', async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert('jobMatches', matchRow({ saved: true, expiresAt: NOW + 3 * DAY }));
      await ctx.db.insert('jobMatches', matchRow({ saved: true, expiresAt: NOW + 10 * DAY, score: 71 }));
      await ctx.db.insert('jobMatches', matchRow({ saved: true, expiresAt: null, score: 72 }));
      await ctx.db.insert('jobMatches', matchRow({ saved: false, expiresAt: NOW + DAY, score: 73 }));
    });
    const res = await dashboardFor(t);
    expect(res.stats.savedJobs).toBe(3);
    expect(res.stats.savedJobsExpiring).toBe(1);
  });

  it('lists upcoming interviews in order and skips past ones', async () => {
    const t = convexTest(schema, modules);
    const iso = (ms: number) => new Date(ms).toISOString();
    await t.run(async (ctx) => {
      await ctx.db.insert('applications', appRow({ role: 'late', startsAt: iso(NOW + 2 * DAY) }));
      await ctx.db.insert('applications', appRow({ role: 'past', startsAt: iso(NOW - DAY) }));
      await ctx.db.insert('applications', appRow({ role: 'soon', startsAt: iso(NOW + DAY) }));
      await ctx.db.insert('applications', appRow({ role: 'none' }));
    });
    const res = await dashboardFor(t);
    expect(res.interviews.map((i) => i.title)).toEqual(['soon', 'late']);
    expect(res.interviews[0]).not.toHaveProperty('meetingUrl');
    expect(res.stats.interviews).toBe(2);
  });

  it('counts active applications excluding SAVED and CLOSED', async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      for (const stage of ['SAVED', 'PREPARING', 'APPLIED', 'OFFER', 'CLOSED'] as const)
        await ctx.db.insert('applications', appRow({ stage, role: stage }));
    });
    const res = await dashboardFor(t);
    expect(res.stats.applications).toBe(5);
    expect(res.stats.activeApplications).toBe(3);
    expect(res.applications.map((a) => a.stage)).toEqual(['OFFER', 'APPLIED', 'PREPARING', 'SAVED']);
  });

  it('counts postings posted in the last 24 hours', async () => {
    const t = convexTest(schema, modules);
    await seedPostings(t, [1, 23, 25]);

    const res = await dashboardFor(t);

    expect(res.stats.newPostingsToday).toBe(2);
  });

  it('returns the 5 newest postings as cards, newest first', async () => {
    const t = convexTest(schema, modules);
    await seedPostings(t, [6, 1, 5, 2, 4, 3]);

    const res = await dashboardFor(t);

    expect(res.latestPostings.map((posting) => posting.title)).toEqual([
      'Posted 1h ago',
      'Posted 2h ago',
      'Posted 3h ago',
      'Posted 4h ago',
      'Posted 5h ago',
    ]);
    expect(Object.keys(res.latestPostings[0]).sort()).toEqual([
      'applyUrl',
      'company',
      'id',
      'location',
      'postedAt',
      'skills',
      'title',
      'workMode',
    ]);
  });
});
