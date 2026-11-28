import type { Id } from '../_generated/dataModel';
import type { MutationCtx } from '../_generated/server';
import { jobDedupeKey } from '../lib/dedupeKey';
import type { JobMatch } from '../../src/shared/schemas/job-match';

export async function saveJobMatch(ctx: MutationCtx, owner: string, match: JobMatch): Promise<Id<'jobMatches'>> {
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
