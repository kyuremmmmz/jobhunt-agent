import type { ParsedPostings } from '../../jobPostings/model';
import { toJobPostingInput } from './mappers';
import {
  freehireEnvelope,
  freehireJob,
  type FetchFn,
} from './model';

// freehire (MIT, https://github.com/strelov1/freehire): hosted keyless job search API.

const SEARCH_URL = 'https://freehire.me/api/v1/jobs/search';
const FETCH_TIMEOUT_MS = 15_000;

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
