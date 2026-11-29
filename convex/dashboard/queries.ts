import { v } from 'convex/values';
import { query, type QueryCtx } from '../_generated/server';
import { getOwner } from '../lib/auth';
import { err, ok, resultOf } from '../lib/result';
import { toDashboard } from './mappers';
import { dashboardData } from './model';

const READ_LIMIT = 500;
const DAY_MS = 86_400_000;
const LATEST_POSTINGS = 5;

// Postings are shared (not owner-scoped); counted from a bounded read.
async function readPostings(ctx: QueryCtx, now: number) {
  const latestPostings = await ctx.db
    .query('jobPostings')
    .withIndex('by_postedAt')
    .order('desc')
    .take(LATEST_POSTINGS);
  const postedToday = await ctx.db
    .query('jobPostings')
    .withIndex('by_postedAt', (q) => q.gte('postedAt', now - DAY_MS))
    .take(READ_LIMIT);
  return { latestPostings, postingsToday: postedToday.length };
}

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
    const { latestPostings, postingsToday } = await readPostings(ctx, now);
    return ok(toDashboard({ matches, applications, latestPostings, postingsToday, now }));
  },
});
