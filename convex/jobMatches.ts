import { v } from 'convex/values';
import { mutation } from './_generated/server';
import { getOwner } from './lib/auth';
import { err, ok, resultOf } from './lib/result';
import { saveJobMatch } from './services/jobMatches';
import { jobMatchInput } from './validators/jobMatch';

export const save = mutation({
  args: { match: jobMatchInput },
  returns: resultOf(v.id('jobMatches')),
  handler: async (ctx, { match }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');
    return ok(await saveJobMatch(ctx, owner, match));
  },
});
