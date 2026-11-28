import { v } from 'convex/values';
import { query } from './_generated/server';
import { getOwner } from './lib/auth';
import { err, ok, resultOf } from './lib/result';
import { getDashboard } from './services/dashboard';
import { dashboardData } from './validators/dashboard';

export const get = query({
  args: { now: v.number() },
  returns: resultOf(dashboardData),
  handler: async (ctx, { now }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');
    return ok(await getDashboard(ctx, owner, now));
  },
});
