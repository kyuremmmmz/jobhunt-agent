import { afterEach, describe, expect, it, vi } from 'vitest';
import type { JobPostingInput } from '../../jobPostings/model';
import { parseFreehireJobs, searchFreehireJobs } from './freehire';
import type { FetchFn } from './model';

type RawJob = Record<string, unknown>;
type FetchCall = {
  url: URL;
  init: RequestInit | undefined;
};
type Envelope = {
  data: RawJob[];
  meta: {
    total: number;
    limit: number;
    offset: number;
  };
};

function rawJob(overrides: RawJob = {}): RawJob {
  return {
    public_slug: 'react-developer-acme-abc123',
    title: 'React Developer',
    company: 'Acme',
    location: 'Manila, Philippines',
    countries: ['ph'],
    work_mode: 'remote',
    enrichment: { employment_type: 'full_time' },
    skills: ['react', 'typescript'],
    apply_url: 'https://freehire.me/api/v1/go/react-developer-acme-abc123?src=web',
    posted_at: '2026-11-28T15:21:42Z',
    ...overrides,
  };
}

function envelope(jobs: RawJob[]): Envelope {
  return { data: jobs, meta: { total: jobs.length, limit: 25, offset: 0 } };
}

describe('parseFreehireJobs', () => {
  it('maps a full item', () => {
    const expected: JobPostingInput = {
      source: 'freehire',
      externalId: 'react-developer-acme-abc123',
      title: 'React Developer',
      company: 'Acme',
      location: 'Manila, Philippines',
      countries: ['ph'],
      workMode: 'remote',
      employmentType: 'full_time',
      skills: ['react', 'typescript'],
      applyUrl: 'https://freehire.me/api/v1/go/react-developer-acme-abc123?src=web',
      postedAt: Date.parse('2026-11-28T15:21:42Z'),
    };

    const result = parseFreehireJobs(envelope([rawJob()]));

    expect(result).toEqual({ postings: [expected], skipped: 0 });
  });

  it('turns missing work_mode and location into null', () => {
    const job = rawJob();
    delete job.work_mode;
    delete job.location;

    const [posting] = parseFreehireJobs(envelope([job])).postings;

    expect(posting.workMode).toBeNull();
    expect(posting.location).toBeNull();
  });

  it('turns an unknown work_mode into null', () => {
    const [posting] = parseFreehireJobs(envelope([rawJob({ work_mode: 'flexible' })])).postings;

    expect(posting.workMode).toBeNull();
  });

  it('skips items without public_slug or with bad posted_at', () => {
    const noSlug = rawJob({ public_slug: '' });
    const badDate = rawJob({ public_slug: 'bad-date', posted_at: 'yesterday' });

    const result = parseFreehireJobs(envelope([noSlug, rawJob(), badDate]));

    expect(result.postings).toHaveLength(1);
    expect(result.skipped).toBe(2);
  });

  it('skips items whose apply_url is not http or https', () => {
    const script = rawJob({ public_slug: 'script', apply_url: 'javascript:alert(1)' });
    const dataUrl = rawJob({ public_slug: 'data', apply_url: 'data:text/html,<b>x</b>' });

    const result = parseFreehireJobs(envelope([script, dataUrl]));

    expect(result.postings).toHaveLength(0);
    expect(result.skipped).toBe(2);
  });

  it('throws on a bad envelope', () => {
    expect(() => parseFreehireJobs({ error: 'x' })).toThrow();
  });
});

describe('searchFreehireJobs', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('aborts a request that hangs past the timeout', async () => {
    vi.useFakeTimers();
    const hangUntilAborted = (_input: string | URL | Request, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      });
    const fetchFn = vi.fn(hangUntilAborted) as FetchFn;

    const pending = searchFreehireJobs('react', 25, fetchFn);
    const rejected = expect(pending).rejects.toThrow('aborted');
    await vi.advanceTimersByTimeAsync(15_000);

    await rejected;
  });

  it('sends keyword, sort and limit, with an abort signal', async () => {
    const calls: FetchCall[] = [];
    const fetchFn = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: new URL(String(input)), init });
      return Response.json(envelope([rawJob()]));
    }) as FetchFn;

    const result = await searchFreehireJobs('react', 25, fetchFn);

    const [{ url, init }] = calls;
    expect(url.origin + url.pathname).toBe('https://freehire.me/api/v1/jobs/search');
    expect(url.searchParams.get('q')).toBe('react');
    expect(url.searchParams.get('sort')).toBe('posted_at');
    expect(url.searchParams.get('limit')).toBe('25');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(result.postings).toHaveLength(1);
  });

  it('throws on a non-OK response', async () => {
    const fetchFn = vi.fn(async () => new Response('', { status: 429 })) as FetchFn;

    await expect(searchFreehireJobs('react', 25, fetchFn)).rejects.toThrow(/freehire 429/);
  });
});
