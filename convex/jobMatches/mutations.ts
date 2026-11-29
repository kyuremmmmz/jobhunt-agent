import { v } from 'convex/values';
import { mutation, type MutationCtx } from '../_generated/server';
import { getOwner } from '../lib/auth';
import { err, ok, resultOf } from '../lib/result';
import type { JobMatch } from '../../src/shared/schemas/job-match';
import { jobMatchInput, removeJobMatchArgs, setJobSavedArgs, type JobMatchId } from './model';

const norm = (s: string) => s.toLowerCase().trim().replace(/\s+/g, ' ');

function jobDedupeKey(company: string | null, title: string): string {
  return `${norm(company ?? 'unknown')}|${norm(title)}`;
}

async function upsertJobMatch(ctx: MutationCtx, owner: string, match: JobMatch): Promise<JobMatchId> {
  const dedupeKey = jobDedupeKey(match.job.company, match.job.title);
  const existing = await ctx.db
    .query('jobMatches')
    .withIndex('by_ownerTokenIdentifier_and_dedupeKey', (q) =>
      q.eq('ownerTokenIdentifier', owner).eq('dedupeKey', dedupeKey),
    )
    .unique();
  if (existing) {
    await ctx.db.patch('jobMatches', existing._id, match);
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

export const save = mutation({
  args: { match: jobMatchInput },
  returns: resultOf(v.id('jobMatches')),
  handler: async (ctx, { match }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');
    return ok(await upsertJobMatch(ctx, owner, match));
  },
});

export const setSaved = mutation({
  args: setJobSavedArgs,
  returns: resultOf(v.null()),
  handler: async (ctx, { jobMatchId, saved }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const match = await ctx.db.get('jobMatches', jobMatchId);
    if (!match || match.ownerTokenIdentifier !== owner) return err('NOT_FOUND');

    await ctx.db.patch('jobMatches', jobMatchId, { saved });
    return ok(null);
  },
});

export const remove = mutation({
  args: removeJobMatchArgs,
  returns: resultOf(v.null()),
  handler: async (ctx, { jobMatchId }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const match = await ctx.db.get('jobMatches', jobMatchId);
    if (!match || match.ownerTokenIdentifier !== owner) return err('NOT_FOUND');

    await ctx.db.delete('jobMatches', jobMatchId);
    return ok(null);
  },
});
