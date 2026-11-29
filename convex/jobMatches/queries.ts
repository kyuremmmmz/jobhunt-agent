import { v } from 'convex/values';
import { query } from '../_generated/server';
import { getOwner } from '../lib/auth';
import { err, ok, resultOf } from '../lib/result';
import { toJobMatchCard } from './mappers';
import { jobMatchCard } from './model';

const LIST_LIMIT = 100;

export const list = query({
  args: {},
  returns: resultOf(v.array(jobMatchCard)),
  handler: async (ctx) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const matches = await ctx.db
      .query('jobMatches')
      .withIndex('by_ownerTokenIdentifier_and_matchScore', (q) => q.eq('ownerTokenIdentifier', owner))
      .order('desc')
      .take(LIST_LIMIT);

    return ok(matches.map(toJobMatchCard));
  },
});
