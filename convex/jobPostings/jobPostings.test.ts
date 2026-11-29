// @vitest-environment edge-runtime
/// <reference types="vite/client" />
import { convexTest } from 'convex-test';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, internal } from '../_generated/api';
import schema from '../schema';
import type { JobPostingDoc, JobPostingInput } from './model';

const modules = import.meta.glob('/convex/**/*.*s');

type TestConvex = ReturnType<typeof convexTest>;
type PostingOverrides = Partial<JobPostingInput>;
type FetchMock = ReturnType<typeof vi.fn>;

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

async function seedPostedDaysAgo(t: TestConvex, daysAgo: number, count = 1): Promise<void> {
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

function allPostings(t: TestConvex): Promise<JobPostingDoc[]> {
  return t.run((ctx) => ctx.db.query('jobPostings').take(500));
}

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

type FreehireReply = {
  status: number;
  slugs: string[];
};
type RepliesByKeyword = Record<string, FreehireReply>;
type FreehireItem = {
  public_slug: string;
  title: string;
  company: string;
  apply_url: string;
  posted_at: string;
};

function freehireItem(slug: string): FreehireItem {
  return {
    public_slug: slug,
    title: `Job ${slug}`,
    company: 'Acme',
    apply_url: `https://freehire.me/api/v1/go/${slug}`,
    posted_at: new Date(Date.now() - DAY_MS).toISOString(),
  };
}

function requestedKeywords(fetchMock: FetchMock): Array<string | null> {
  return fetchMock.mock.calls.map(([input]) => {
    const url = new URL(String(input));
    return url.searchParams.get('q');
  });
}

function stubFreehire(replies: RepliesByKeyword): FetchMock {
  const fetchMock = vi.fn(async (input: string | URL | Request) => {
    const keyword = new URL(String(input)).searchParams.get('q') ?? '';
    const reply = replies[keyword] ?? { status: 200, slugs: [] };
    if (reply.status !== 200) return new Response('', { status: reply.status });
    return Response.json({ data: reply.slugs.map(freehireItem) });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('jobPostings.fetchFromFreehire', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('saves postings from every keyword', async () => {
    const t = convexTest(schema, modules);
    vi.stubEnv('FREEHIRE_QUERIES', 'react,next.js');
    stubFreehire({
      react: { status: 200, slugs: ['react-1'] },
      'next.js': { status: 200, slugs: ['next-1'] },
    });

    await t.action(internal.jobPostings.actions.fetchFromFreehire, {});

    expect(await allPostings(t)).toHaveLength(2);
  });

  it('dedupes postings across keywords', async () => {
    const t = convexTest(schema, modules);
    vi.stubEnv('FREEHIRE_QUERIES', 'react,next.js');
    stubFreehire({
      react: { status: 200, slugs: ['shared-1'] },
      'next.js': { status: 200, slugs: ['shared-1'] },
    });

    await t.action(internal.jobPostings.actions.fetchFromFreehire, {});

    expect(await allPostings(t)).toHaveLength(1);
  });

  it('one failing keyword does not stop the others', async () => {
    const t = convexTest(schema, modules);
    vi.stubEnv('FREEHIRE_QUERIES', 'broken,react');
    stubFreehire({
      broken: { status: 500, slugs: [] },
      react: { status: 200, slugs: ['react-1'] },
    });

    await t.action(internal.jobPostings.actions.fetchFromFreehire, {});

    expect(await allPostings(t)).toHaveLength(1);
  });

  it('cleans messy keywords', async () => {
    const t = convexTest(schema, modules);
    vi.stubEnv('FREEHIRE_QUERIES', ' react, ,REACT,next.js ');
    const fetchMock = stubFreehire({});

    await t.action(internal.jobPostings.actions.fetchFromFreehire, {});

    expect(requestedKeywords(fetchMock)).toEqual(['react', 'next.js']);
  });

  it('caps the run at 10 keywords', async () => {
    const t = convexTest(schema, modules);
    const twelveKeywords = Array.from({ length: 12 }, (_, i) => `keyword-${i}`);
    vi.stubEnv('FREEHIRE_QUERIES', twelveKeywords.join(','));
    const fetchMock = stubFreehire({});

    await t.action(internal.jobPostings.actions.fetchFromFreehire, {});

    expect(requestedKeywords(fetchMock)).toEqual(twelveKeywords.slice(0, 10));
  });

  it('does nothing when FREEHIRE_QUERIES is unset', async () => {
    const t = convexTest(schema, modules);
    vi.stubEnv('FREEHIRE_QUERIES', undefined);
    const fetchMock = stubFreehire({});

    await t.action(internal.jobPostings.actions.fetchFromFreehire, {});

    expect(fetchMock).not.toHaveBeenCalled();
    expect(await allPostings(t)).toHaveLength(0);
  });
});

const HOUR_MS = 60 * 60 * 1000;
const OWNER = { tokenIdentifier: 'owner' };

function firstPage(numItems: number) {
  return {
    paginationOpts: {
      numItems,
      cursor: null,
    },
  };
}

async function seedPostedHoursAgo(t: TestConvex, hoursAgo: number[]): Promise<void> {
  await t.run(async (ctx) => {
    for (const hours of hoursAgo) {
      await ctx.db.insert('jobPostings', {
        ...posting({ externalId: `posted-${hours}h` }),
        postedAt: Date.now() - hours * HOUR_MS,
        firstSeenAt: Date.now(),
      });
    }
  });
}

describe('jobPostings.list', () => {
  it('returns an empty, finished page when signed out', async () => {
    const t = convexTest(schema, modules);
    await seedPostedHoursAgo(t, [1, 2]);

    const result = await t.query(api.jobPostings.queries.list, firstPage(25));

    expect(result.page).toEqual([]);
    expect(result.isDone).toBe(true);
  });

  it('returns newest first, mapped to the card shape', async () => {
    const t = convexTest(schema, modules);
    await seedPostedHoursAgo(t, [2, 1, 3]);

    const result = await t.withIdentity(OWNER).query(api.jobPostings.queries.list, firstPage(25));

    expect(result.page).toHaveLength(3);
    const ages = result.page.map((card) => card.postedAt);
    expect(ages).toEqual([...ages].sort((a, b) => b - a));
    expect(Object.keys(result.page[0]).sort()).toEqual([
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

  it('continues from the cursor with no overlap', async () => {
    const t = convexTest(schema, modules);
    await seedPostedHoursAgo(t, [1, 2, 3]);
    const asOwner = t.withIdentity(OWNER);

    const first = await asOwner.query(api.jobPostings.queries.list, firstPage(2));
    const second = await asOwner.query(api.jobPostings.queries.list, {
      paginationOpts: {
        numItems: 2,
        cursor: first.continueCursor,
      },
    });

    expect(first.page).toHaveLength(2);
    expect(first.isDone).toBe(false);
    expect(second.page).toHaveLength(1);
    const ids = [...first.page, ...second.page].map((card) => card.id);
    expect(new Set(ids).size).toBe(3);
  });
});
