import type { QueryCtx } from '../_generated/server';
import { toDashboard } from '../mappers/dashboard';

const LIMIT = 500;

export async function getDashboard(ctx: QueryCtx, owner: string, now: number) {
  const matches = await ctx.db
    .query('jobMatches')
    .withIndex('by_ownerTokenIdentifier_and_matchScore', (q) => q.eq('ownerTokenIdentifier', owner))
    .order('desc')
    .take(LIMIT);
  const applications = await ctx.db
    .query('applications')
    .withIndex('by_ownerTokenIdentifier', (q) => q.eq('ownerTokenIdentifier', owner))
    .order('desc')
    .take(LIMIT);
  return toDashboard({ matches, applications, now });
}
