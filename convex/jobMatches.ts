import { zodToConvex } from 'convex-helpers/server/zod4';
import { v } from 'convex/values';
import { jobMatchSchema } from '../src/shared/schemas/job-match';
import { mutation } from './_generated/server';
import { requireOwner } from './lib/auth';
import { jobDedupeKey } from './lib/dedupeKey';

export const save = mutation({
  args: { match: zodToConvex(jobMatchSchema) },
  returns: v.id('jobMatches'),
  handler: async (ctx, { match }) => {
    const ownerTokenIdentifier = await requireOwner(ctx);
    const dedupeKey = jobDedupeKey(match.job.company, match.job.title);
    const existing = await ctx.db
      .query('jobMatches')
      .withIndex('by_ownerTokenIdentifier_and_dedupeKey', (q) =>
        q.eq('ownerTokenIdentifier', ownerTokenIdentifier).eq('dedupeKey', dedupeKey),
      )
      .unique();
    if (existing) {
      await ctx.db.patch(existing._id, match);
      return existing._id;
    }
    return await ctx.db.insert('jobMatches', {
      ...match,
      ownerTokenIdentifier,
      dedupeKey,
      saved: false,
      reviewedAt: null,
      expiresAt: null,
    });
  },
});
