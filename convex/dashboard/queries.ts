import { v } from 'convex/values';
import { query, type QueryCtx } from '../_generated/server';
import { getOwner } from '../lib/auth';
import { err, ok, resultOf } from '../lib/result';
import { toDashboard } from './mappers';
import { dashboardData } from './model';

const READ_LIMIT = 500;

async function readDashboardRows(ctx: QueryCtx, owner: string) {
  const matches = await ctx.db
    .query('jobMatches')
    .withIndex('by_ownerTokenIdentifier_and_matchScore', (q) => q.eq('ownerTokenIdentifier', owner))
    .order('desc')
    .take(READ_LIMIT);
  const applications = await ctx.db
    .query('applications')
    .withIndex('by_ownerTokenIdentifier', (q) => q.eq('ownerTokenIdentifier', owner))
    .order('desc')
    .take(READ_LIMIT);
  return { matches, applications };
}

export const get = query({
  args: { now: v.number() },
  returns: resultOf(dashboardData),
  handler: async (ctx, { now }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');
    const { matches, applications } = await readDashboardRows(ctx, owner);
    return ok(toDashboard({ matches, applications, now }));
  },
});
