import { v } from 'convex/values';
import { query } from './_generated/server';
import { getOwner } from './lib/auth';
import { err, ok, resultOf } from './lib/result';
import { dashboardData, getDashboard } from './model/dashboard';

export const get = query({
  args: { now: v.number() },
  returns: resultOf(dashboardData),
  handler: async (ctx, { now }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');
    const dashboard = await getDashboard(ctx, owner, now);
    return ok(dashboard);
  },
});
