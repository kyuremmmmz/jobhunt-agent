// @vitest-environment edge-runtime
/// <reference types="vite/client" />
import { convexTest } from 'convex-test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { internal } from '../_generated/api';
import schema from '../schema';
import type { JobPostingInput } from './model';

const modules = import.meta.glob('/convex/**/*.*s');

type TestConvex = ReturnType<typeof convexTest>;
type PostingOverrides = Partial<JobPostingInput>;

const DAY_MS = 24 * 60 * 60 * 1000;

function posting(overrides: PostingOverrides = {}): JobPostingInput {
  return {
    source: 'freehire',
    externalId: 'react-dev-acme-1',
    title: 'React Developer',
    company: 'Acme',
    location: 'Manila, Philippines',
    countries: ['ph'],
    workMode: 'remote',
    employmentType: 'full_time',
    skills: ['react', 'typescript'],
    applyUrl: 'https://freehire.me/api/v1/go/react-dev-acme-1',
    postedAt: Date.now() - DAY_MS,
    ...overrides,
  };
}

async function seedPostedDaysAgo(t: TestConvex, daysAgo: number, count = 1) {
  await t.run(async (ctx) => {
    for (let i = 0; i < count; i++) {
      await ctx.db.insert('jobPostings', {
        ...posting({ externalId: `seed-${daysAgo}-${i}` }),
        postedAt: Date.now() - daysAgo * DAY_MS,
        firstSeenAt: Date.now(),
      });
    }
  });
}

const allPostings = (t: TestConvex) =>
  t.run((ctx) => ctx.db.query('jobPostings').take(500));

afterEach(() => {
  vi.useRealTimers();
});

describe('jobPostings.upsertMany', () => {
  it('inserts new postings', async () => {
    const t = convexTest(schema, modules);

    const result = await t.mutation(internal.jobPostings.mutations.upsertMany, {
      postings: [posting(), posting({ externalId: 'next-dev-beta-2', company: 'Beta' })],
    });

    const rows = await allPostings(t);
    expect(result).toEqual({ inserted: 2, updated: 0 });
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => typeof row.firstSeenAt === 'number')).toBe(true);
  });

  it('updates an existing posting instead of duplicating', async () => {
    const t = convexTest(schema, modules);
    await t.mutation(internal.jobPostings.mutations.upsertMany, { postings: [posting()] });
    const [before] = await allPostings(t);

    const result = await t.mutation(internal.jobPostings.mutations.upsertMany, {
      postings: [posting({ title: 'Senior React Developer' })],
    });

    const rows = await allPostings(t);
    expect(result).toEqual({ inserted: 0, updated: 1 });
    expect(rows).toHaveLength(1);
    expect(rows[0].title).toBe('Senior React Developer');
    expect(rows[0].firstSeenAt).toBe(before.firstSeenAt);
  });

  it('skips postings older than retention', async () => {
    const t = convexTest(schema, modules);

    const result = await t.mutation(internal.jobPostings.mutations.upsertMany, {
      postings: [posting({ postedAt: Date.now() - 31 * DAY_MS })],
    });

    expect(result).toEqual({ inserted: 0, updated: 0 });
    expect(await allPostings(t)).toHaveLength(0);
  });
});

describe('jobPostings.deleteExpired', () => {
  it('removes old rows and keeps recent ones', async () => {
    const t = convexTest(schema, modules);
    await seedPostedDaysAgo(t, 31);
    await seedPostedDaysAgo(t, 1);

    const deleted = await t.mutation(internal.jobPostings.mutations.deleteExpired, {});

    const rows = await allPostings(t);
    expect(deleted).toBe(1);
    expect(rows).toHaveLength(1);
    expect(rows[0].externalId).toBe('seed-1-0');
  });

  it('continues in batches', async () => {
    vi.useFakeTimers();
    const t = convexTest(schema, modules);
    await seedPostedDaysAgo(t, 31, 201);

    const deleted = await t.mutation(internal.jobPostings.mutations.deleteExpired, {});
    await t.finishAllScheduledFunctions(vi.runAllTimers);

    expect(deleted).toBe(200);
    expect(await allPostings(t)).toHaveLength(0);
  });
});
