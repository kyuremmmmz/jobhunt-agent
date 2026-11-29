import { v } from 'convex/values';
import { query } from '../_generated/server';
import { getOwner } from '../lib/auth';
import { err, ok, resultOf } from '../lib/result';
import { toSettingsView } from './mappers';
import { settingsView } from './model';

export const get = query({
  args: {},
  returns: resultOf(v.union(settingsView, v.null())),
  handler: async (ctx) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const settings = await ctx.db
      .query('settings')
      .withIndex('by_ownerTokenIdentifier', (q) => q.eq('ownerTokenIdentifier', owner))
      .unique();

    return ok(settings ? toSettingsView(settings) : null);
  },
});
