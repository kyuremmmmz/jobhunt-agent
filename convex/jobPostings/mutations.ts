import { v } from 'convex/values';
import { internal } from '../_generated/api';
import { internalMutation, type MutationCtx } from '../_generated/server';
import {
  jobPostingInput,
  upsertResult,
  type JobPostingInput,
  type UpsertOutcome,
  type UpsertResult,
} from './model';

const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION_DAYS = 30;
const DELETE_BATCH = 200;

function retentionCutoff(now: number): number {
  return now - RETENTION_DAYS * DAY_MS;
}

async function upsertPosting(
  ctx: MutationCtx,
  posting: JobPostingInput,
  now: number,
): Promise<UpsertOutcome> {
  const existing = await ctx.db
    .query('jobPostings')
    .withIndex('by_source_and_externalId', (q) =>
      q.eq('source', posting.source).eq('externalId', posting.externalId),
    )
    .unique();

  if (existing) {
    await ctx.db.patch('jobPostings', existing._id, posting);
    return 'updated';
  }

  await ctx.db.insert('jobPostings', { ...posting, firstSeenAt: now });
  return 'inserted';
}

export const upsertMany = internalMutation({
  args: { postings: v.array(jobPostingInput) },
  returns: upsertResult,
  handler: async (ctx, { postings }) => {
    const now = Date.now();
    const cutoff = retentionCutoff(now);
    const result: UpsertResult = { inserted: 0, updated: 0 };

    for (const posting of postings) {
      if (posting.postedAt < cutoff) continue;
      const outcome = await upsertPosting(ctx, posting, now);
      result[outcome] += 1;
    }

    return result;
  },
});

export const deleteExpired = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const cutoff = retentionCutoff(Date.now());
    const expired = await ctx.db
      .query('jobPostings')
      .withIndex('by_postedAt', (q) => q.lt('postedAt', cutoff))
      .take(DELETE_BATCH);

    for (const posting of expired) {
      await ctx.db.delete('jobPostings', posting._id);
    }

    if (expired.length === DELETE_BATCH) {
      await ctx.scheduler.runAfter(0, internal.jobPostings.mutations.deleteExpired, {});
    }

    return expired.length;
  },
});
