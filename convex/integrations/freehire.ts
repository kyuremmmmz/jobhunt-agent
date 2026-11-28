import { z } from 'zod';
import type { JobPostingInput, ParsedPostings } from '../jobPostings/model';

// freehire (MIT, https://github.com/strelov1/freehire): hosted keyless job search API.

const SEARCH_URL = 'https://freehire.me/api/v1/jobs/search';
const FETCH_TIMEOUT_MS = 15_000;

const freehireWorkMode = z.enum(['remote', 'hybrid', 'onsite']);

const freehireJob = z.object({
  public_slug: z.string().min(1),
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().nullish(),
  countries: z.array(z.string()).nullish(),
  work_mode: freehireWorkMode.nullish().catch(null),
  enrichment: z
    .object({ employment_type: z.string().nullish() })
    .nullish(),
  skills: z.array(z.string()).nullish(),
  // http(s) only: this URL becomes a link in the app, so javascript:/data: must never pass.
  apply_url: z.httpUrl(),
  posted_at: z.string().refine((value) => Number.isFinite(Date.parse(value))),
});

const freehireEnvelope = z.object({
  data: z.array(z.unknown()),
});

type FreehireJob = z.infer<typeof freehireJob>;
type FetchFn = typeof fetch;

function toJobPostingInput(job: FreehireJob): JobPostingInput {
  return {
    source: 'freehire',
    externalId: job.public_slug,
    title: job.title,
    company: job.company,
    location: job.location ?? null,
    countries: job.countries ?? [],
    workMode: job.work_mode ?? null,
    employmentType: job.enrichment?.employment_type ?? null,
    skills: job.skills ?? [],
    applyUrl: job.apply_url,
    postedAt: Date.parse(job.posted_at),
  };
}

/** Maps a search response. Throws on a bad envelope; skips (and counts) bad items. */
export function parseFreehireJobs(body: unknown): ParsedPostings {
  const { data } = freehireEnvelope.parse(body);
  const result: ParsedPostings = { postings: [], skipped: 0 };

  for (const item of data) {
    const parsed = freehireJob.safeParse(item);
    if (parsed.success) {
      result.postings.push(toJobPostingInput(parsed.data));
    } else {
      result.skipped += 1;
    }
  }

  return result;
}

function searchUrl(keyword: string, limit: number): URL {
  const url = new URL(SEARCH_URL);
  url.searchParams.set('q', keyword);
  url.searchParams.set('sort', 'posted_at');
  url.searchParams.set('limit', String(limit));
  return url;
}

/** Newest postings for one keyword. Throws on timeout, non-OK status, or a bad envelope. */
export async function searchFreehireJobs(
  keyword: string,
  limit: number,
  fetchFn: FetchFn = fetch,
): Promise<ParsedPostings> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetchFn(searchUrl(keyword, limit), {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'jobhunt-agent',
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`freehire ${response.status}`);
    }

    return parseFreehireJobs(await response.json());
  } finally {
    clearTimeout(timer);
  }
}
