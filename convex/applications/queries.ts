import { v } from 'convex/values';
import { query, type QueryCtx } from '../_generated/server';
import { getOwner } from '../lib/auth';
import { err, ok, resultOf } from '../lib/result';
import { toApplicationDetail } from './mappers';
import { applicationDetail, type ApplicationDoc, type ApplicationDetail } from './model';

const LIST_LIMIT = 100;
const TIMELINE_LIMIT = 50;

async function withTimeline(ctx: QueryCtx, doc: ApplicationDoc): Promise<ApplicationDetail> {
  const events = await ctx.db
    .query('applicationTimelineEvents')
    .withIndex('by_applicationId', (q) => q.eq('applicationId', doc._id))
    .order('desc')
    .take(TIMELINE_LIMIT);
  return toApplicationDetail(doc, events);
}

export const list = query({
  args: {},
  returns: resultOf(v.array(applicationDetail)),
  handler: async (ctx) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const applications = await ctx.db
      .query('applications')
      .withIndex('by_ownerTokenIdentifier', (q) => q.eq('ownerTokenIdentifier', owner))
      .order('desc')
      .take(LIST_LIMIT);

    return ok(await Promise.all(applications.map((doc) => withTimeline(ctx, doc))));
  },
});
