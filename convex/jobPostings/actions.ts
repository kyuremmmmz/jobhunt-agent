import { v } from 'convex/values';
import { internal } from '../_generated/api';
import { internalAction } from '../_generated/server';
import { searchFreehireJobs } from '../integrations/freehire/freehire';
import type { FetchSummary, JobPostingInput } from './model';

const PAGE_SIZE = 25;
const MAX_KEYWORDS = 10;

/** FREEHIRE_QUERIES → trimmed, non-empty, case-insensitively unique keywords. */
function readKeywords(raw: string | undefined): string[] {
  const seen = new Set<string>();
  const keywords: string[] = [];

  for (const part of (raw ?? '').split(',')) {
    const keyword = part.trim();
    const key = keyword.toLowerCase();
    if (!keyword || seen.has(key)) continue;
    seen.add(key);
    keywords.push(keyword);
  }

  return keywords.slice(0, MAX_KEYWORDS);
}

function dedupeByExternalId(postings: JobPostingInput[]): JobPostingInput[] {
  const byId = new Map<string, JobPostingInput>();

  for (const posting of postings) {
    if (!byId.has(posting.externalId)) byId.set(posting.externalId, posting);
  }

  return [...byId.values()];
}

export const fetchFromFreehire = internalAction({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const keywords = readKeywords(process.env.FREEHIRE_QUERIES);
    if (keywords.length === 0) {
      console.warn('freehire fetch skipped: FREEHIRE_QUERIES is not set');
      return null;
    }

    const summary: FetchSummary = {
      keywords,
      fetched: 0,
      inserted: 0,
      updated: 0,
      skipped: 0,
      failedKeywords: [],
    };
    const collected: JobPostingInput[] = [];

    // One keyword at a time: gentle on the API, and one failure never stops the rest.
    for (const keyword of keywords) {
      try {
        const { postings, skipped } = await searchFreehireJobs(keyword, PAGE_SIZE);
        collected.push(...postings);
        summary.skipped += skipped;
      } catch (error) {
        summary.failedKeywords.push(keyword);
        console.error(`freehire fetch failed for "${keyword}"`, error);
      }
    }

    const postings = dedupeByExternalId(collected);
    summary.fetched = postings.length;

    if (postings.length > 0) {
      const saved = await ctx.runMutation(internal.jobPostings.mutations.upsertMany, { postings });
      summary.inserted = saved.inserted;
      summary.updated = saved.updated;
    }

    console.log('freehire fetch done', summary);
    return null;
  },
});
