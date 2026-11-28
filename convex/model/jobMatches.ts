import { zodToConvex } from 'convex-helpers/server/zod4';
import { v } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
import { jobMatchSchema, type JobMatch } from '../../src/shared/schemas/job-match';

export type JobMatchDoc = Doc<'jobMatches'>;
export type JobMatchId = Id<'jobMatches'>;

export const jobMatchInput = zodToConvex(jobMatchSchema);

export const eligibility = v.union(
  v.literal('ELIGIBLE'),
  v.literal('POTENTIALLY_ELIGIBLE'),
  v.literal('NOT_ELIGIBLE'),
);

export const jobMatchSummary = v.object({
  id: v.id('jobMatches'),
  title: v.string(),
  company: v.string(),
  workArrangement: v.string(),
  salary: v.union(v.string(), v.null()),
  matchScore: v.number(),
  eligibility,
});

export const setJobSavedArgs = v.object({ jobMatchId: v.id('jobMatches'), saved: v.boolean() });

const norm = (s: string) => s.toLowerCase().trim().replace(/\s+/g, ' ');

function jobDedupeKey(company: string | null, title: string): string {
  return `${norm(company ?? 'unknown')}|${norm(title)}`;
}

export function toJobMatchSummary(doc: JobMatchDoc) {
  return {
    id: doc._id,
    title: doc.job.title,
    company: doc.job.company ?? 'Unknown company',
    workArrangement: doc.job.workArrangement,
    salary: doc.job.salary,
    matchScore: doc.matchScore,
    eligibility: doc.eligibility,
  };
}

export async function saveJobMatch(ctx: MutationCtx, owner: string, match: JobMatch): Promise<JobMatchId> {
  const dedupeKey = jobDedupeKey(match.job.company, match.job.title);
  const existing = await ctx.db
    .query('jobMatches')
    .withIndex('by_ownerTokenIdentifier_and_dedupeKey', (q) =>
      q.eq('ownerTokenIdentifier', owner).eq('dedupeKey', dedupeKey),
    )
    .unique();
  if (existing) {
    await ctx.db.patch(existing._id, match);
    return existing._id;
  }
  return await ctx.db.insert('jobMatches', {
    ...match,
    ownerTokenIdentifier: owner,
    dedupeKey,
    saved: false,
    reviewedAt: null,
    expiresAt: null,
  });
}
