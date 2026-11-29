// @vitest-environment edge-runtime
import { convexTest } from 'convex-test';
import { describe, expect, it } from 'vitest';
import { api } from '../_generated/api';
import schema from '../schema';
import type { Id } from '../_generated/dataModel';
import type { Result } from '../lib/result';
import type { JobMatch } from '../../src/shared/schemas/job-match';

const modules = import.meta.glob('/convex/**/*.*s');

function dataOf(res: Result<Id<'jobMatches'>>): Id<'jobMatches'> {
  if (!res.ok) throw new Error(`expected ok, got ${res.error}`);
  return res.data;
}

function match(overrides: { company?: string | null; title?: string; matchScore?: number } = {}): JobMatch {
  const { company = 'Acme', title = 'Frontend Engineer', matchScore = 70 } = overrides;
  return {
    jobId: 'job-1',
    matchScore,
    eligibility: 'ELIGIBLE',
    recommendation: 'GOOD_MATCH',
    criteria: { skills: 80, experience: 70, salary: null, workArrangement: 100, careerAlignment: 60 },
    job: { title, company, workArrangement: 'Remote', employmentType: 'Full-time', salary: null },
    matchedSkills: ['React'],
    transferableSkills: [],
    missingRequiredSkills: [],
    missingPreferredSkills: [],
    eligibilityIssues: [],
    strengths: ['Strong React'],
    risks: [],
    applicationReadiness: {
      ready: true,
      experienceToEmphasize: [],
      projectsToHighlight: [],
      clarificationsNeeded: [],
      suggestedImprovements: [],
      questionsBeforeApplying: [],
    },
    reasoning: 'Good fit',
    confidence: 'HIGH',
  };
}

describe('jobMatches.save', () => {
  it('rejects unauthenticated saves', async () => {
    const t = convexTest(schema, modules);
    await expect(t.mutation(api.jobMatches.mutations.save, { match: match() })).resolves.toEqual({ ok: false, error: 'UNAUTHENTICATED' });
  });

  it('inserts a new match owned by the caller', async () => {
    const t = convexTest(schema, modules);
    const id = dataOf(await t.withIdentity({ tokenIdentifier: 'owner' }).mutation(api.jobMatches.mutations.save, { match: match() }));
    const row = await t.run((ctx) => ctx.db.get(id));
    expect(row).toMatchObject({
      ownerTokenIdentifier: 'owner',
      saved: false,
      reviewedAt: null,
      expiresAt: null,
      matchScore: 70,
    });
  });

  it('upserts the same job regardless of case and spacing', async () => {
    const t = convexTest(schema, modules);
    const as = t.withIdentity({ tokenIdentifier: 'owner' });
    const first = dataOf(await as.mutation(api.jobMatches.mutations.save, { match: match() }));
    const before = await t.run((ctx) => ctx.db.get(first));
    const second = dataOf(
      await as.mutation(api.jobMatches.mutations.save, {
        match: match({ company: ' acme ', title: 'frontend  engineer', matchScore: 85 }),
      }),
    );
    const rows = await t.run((ctx) => ctx.db.query('jobMatches').collect());
    expect(second).toBe(first);
    expect(rows).toHaveLength(1);
    expect(rows[0].matchScore).toBe(85);
    expect(rows[0]._creationTime).toBe(before!._creationTime);
  });

  it('keeps saved and reviewedAt on re-score', async () => {
    const t = convexTest(schema, modules);
    const as = t.withIdentity({ tokenIdentifier: 'owner' });
    const id = dataOf(await as.mutation(api.jobMatches.mutations.save, { match: match() }));
    await t.run((ctx) => ctx.db.patch(id, { saved: true, reviewedAt: 1, expiresAt: 5 }));
    await as.mutation(api.jobMatches.mutations.save, { match: match({ matchScore: 90 }) });
    const row = await t.run((ctx) => ctx.db.get(id));
    expect(row).toMatchObject({ saved: true, reviewedAt: 1, expiresAt: 5, matchScore: 90 });
  });

  it('saves a match with no company', async () => {
    const t = convexTest(schema, modules);
    const id = dataOf(
      await t
        .withIdentity({ tokenIdentifier: 'owner' })
        .mutation(api.jobMatches.mutations.save, { match: match({ company: null }) }),
    );
    const row = await t.run((ctx) => ctx.db.get(id));
    expect(row?.dedupeKey.startsWith('unknown|')).toBe(true);
  });

  it('does not merge across owners', async () => {
    const t = convexTest(schema, modules);
    await t.withIdentity({ tokenIdentifier: 'owner' }).mutation(api.jobMatches.mutations.save, { match: match() });
    await t.withIdentity({ tokenIdentifier: 'other' }).mutation(api.jobMatches.mutations.save, { match: match() });
    const rows = await t.run((ctx) => ctx.db.query('jobMatches').collect());
    expect(rows).toHaveLength(2);
  });
});

describe('jobMatches.list', () => {
  it('rejects signed-out readers', async () => {
    const t = convexTest(schema, modules);

    await expect(t.query(api.jobMatches.queries.list, {})).resolves.toEqual({
      ok: false,
      error: 'UNAUTHENTICATED',
    });
  });

  it("returns only the owner's matches, highest score first", async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity({ tokenIdentifier: 'owner' });
    const other = t.withIdentity({ tokenIdentifier: 'other' });
    await owner.mutation(api.jobMatches.mutations.save, { match: match({ title: 'Low', matchScore: 40 }) });
    await owner.mutation(api.jobMatches.mutations.save, { match: match({ title: 'High', company: 'Beta', matchScore: 90 }) });
    await other.mutation(api.jobMatches.mutations.save, { match: match({ title: 'Not mine', matchScore: 99 }) });

    const result = await owner.query(api.jobMatches.queries.list, {});

    if (!result.ok) throw new Error(result.error);
    expect(result.data.map((card) => card.title)).toEqual(['High', 'Low']);
  });

  it('maps a match to the card shape', async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity({ tokenIdentifier: 'owner' });
    const saved = match({ company: null });
    saved.reasoning = 'Strong React background. Missing GraphQL.';
    await owner.mutation(api.jobMatches.mutations.save, { match: saved });

    const result = await owner.query(api.jobMatches.queries.list, {});

    if (!result.ok) throw new Error(result.error);
    expect(result.data[0]).toMatchObject({
      title: 'Frontend Engineer',
      company: 'Unknown company',
      workArrangement: 'Remote',
      employmentType: 'Full-time',
      summary: 'Strong React background.',
      reasoning: 'Strong React background. Missing GraphQL.',
      confidence: 'HIGH',
      saved: false,
    });
  });
});

describe('jobMatches.setSaved', () => {
  it('rejects signed-out callers', async () => {
    const t = convexTest(schema, modules);
    const id = dataOf(await t.withIdentity({ tokenIdentifier: 'owner' }).mutation(api.jobMatches.mutations.save, { match: match() }));

    const result = await t.mutation(api.jobMatches.mutations.setSaved, { jobMatchId: id, saved: true });

    expect(result).toEqual({ ok: false, error: 'UNAUTHENTICATED' });
  });

  it("saves and unsaves the owner's match", async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity({ tokenIdentifier: 'owner' });
    const id = dataOf(await owner.mutation(api.jobMatches.mutations.save, { match: match() }));

    await owner.mutation(api.jobMatches.mutations.setSaved, { jobMatchId: id, saved: true });
    const afterSave = await t.run((ctx) => ctx.db.get(id));
    await owner.mutation(api.jobMatches.mutations.setSaved, { jobMatchId: id, saved: false });
    const afterUnsave = await t.run((ctx) => ctx.db.get(id));

    expect(afterSave?.saved).toBe(true);
    expect(afterUnsave?.saved).toBe(false);
  });

  it("refuses another owner's match as not found", async () => {
    const t = convexTest(schema, modules);
    const id = dataOf(await t.withIdentity({ tokenIdentifier: 'owner' }).mutation(api.jobMatches.mutations.save, { match: match() }));

    const result = await t
      .withIdentity({ tokenIdentifier: 'intruder' })
      .mutation(api.jobMatches.mutations.setSaved, { jobMatchId: id, saved: true });
    const row = await t.run((ctx) => ctx.db.get(id));

    expect(result).toEqual({ ok: false, error: 'NOT_FOUND' });
    expect(row?.saved).toBe(false);
  });
});

describe('jobMatches.remove', () => {
  it("deletes the owner's match", async () => {
    const t = convexTest(schema, modules);
    const owner = t.withIdentity({ tokenIdentifier: 'owner' });
    const id = dataOf(await owner.mutation(api.jobMatches.mutations.save, { match: match() }));

    const result = await owner.mutation(api.jobMatches.mutations.remove, { jobMatchId: id });

    expect(result).toEqual({ ok: true, data: null });
    expect(await t.run((ctx) => ctx.db.get(id))).toBeNull();
  });

  it("refuses another owner's match as not found", async () => {
    const t = convexTest(schema, modules);
    const id = dataOf(await t.withIdentity({ tokenIdentifier: 'owner' }).mutation(api.jobMatches.mutations.save, { match: match() }));

    const result = await t
      .withIdentity({ tokenIdentifier: 'intruder' })
      .mutation(api.jobMatches.mutations.remove, { jobMatchId: id });

    expect(result).toEqual({ ok: false, error: 'NOT_FOUND' });
    expect(await t.run((ctx) => ctx.db.get(id))).not.toBeNull();
  });
});
