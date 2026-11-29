import { v } from 'convex/values';
import { mutation, type MutationCtx } from '../_generated/server';
import { getOwner } from '../lib/auth';
import { err, ok, resultOf } from '../lib/result';
import { STAGE_LABELS } from '../../src/shared/config/applicationStages';
import {
  createApplicationArgs,
  removeApplicationArgs,
  setApplicationStageArgs,
  setChecklistItemDoneArgs,
  type ApplicationDoc,
  type ApplicationId,
  type ApplicationStage,
} from './model';

const NOT_YET_APPLIED: ReadonlySet<ApplicationStage> = new Set(['SAVED', 'PREPARING']);
const TIMELINE_DELETE_BATCH = 100;

/** First time the application passes "applied", stamp the date; never overwrite it. */
function appliedAtFor(current: string | null, stage: ApplicationStage, now: string): string | null {
  if (current) return current;
  return NOT_YET_APPLIED.has(stage) ? null : now;
}

async function addTimelineEvent(ctx: MutationCtx, applicationId: ApplicationId, label: string, at: string) {
  await ctx.db.insert('applicationTimelineEvents', {
    applicationId,
    label,
    at,
  });
}

async function deleteTimeline(ctx: MutationCtx, applicationId: ApplicationId) {
  let hasMore = true;
  while (hasMore) {
    const events = await ctx.db
      .query('applicationTimelineEvents')
      .withIndex('by_applicationId', (q) => q.eq('applicationId', applicationId))
      .take(TIMELINE_DELETE_BATCH);
    for (const event of events) {
      await ctx.db.delete('applicationTimelineEvents', event._id);
    }
    hasMore = events.length === TIMELINE_DELETE_BATCH;
  }
}

/** The caller's application, or null when it is missing or someone else's. */
async function ownedApplication(
  ctx: MutationCtx,
  owner: string,
  applicationId: ApplicationId,
): Promise<ApplicationDoc | null> {
  const application = await ctx.db.get('applications', applicationId);
  if (!application || application.ownerTokenIdentifier !== owner) return null;
  return application;
}

export const create = mutation({
  args: createApplicationArgs,
  returns: resultOf(v.id('applications')),
  handler: async (ctx, { role, company, stage }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const now = new Date().toISOString();
    const applicationId = await ctx.db.insert('applications', {
      ownerTokenIdentifier: owner,
      role,
      company,
      stage,
      appliedAt: appliedAtFor(null, stage, now),
      nextAction: null,
      interview: null,
      checklist: [],
    });
    await addTimelineEvent(ctx, applicationId, 'Added to tracker', now);

    return ok(applicationId);
  },
});

export const setStage = mutation({
  args: setApplicationStageArgs,
  returns: resultOf(v.null()),
  handler: async (ctx, { applicationId, stage }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const application = await ownedApplication(ctx, owner, applicationId);
    if (!application) return err('NOT_FOUND');
    if (application.stage === stage) return ok(null);

    const now = new Date().toISOString();
    await ctx.db.patch('applications', applicationId, {
      stage,
      appliedAt: appliedAtFor(application.appliedAt, stage, now),
    });
    await addTimelineEvent(ctx, applicationId, `Status changed to ${STAGE_LABELS[stage].toLowerCase()}`, now);

    return ok(null);
  },
});

export const setChecklistItemDone = mutation({
  args: setChecklistItemDoneArgs,
  returns: resultOf(v.null()),
  handler: async (ctx, { applicationId, itemId, done }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const application = await ownedApplication(ctx, owner, applicationId);
    if (!application) return err('NOT_FOUND');
    if (!application.checklist.some((item) => item.id === itemId)) return err('NOT_FOUND');

    const checklist = application.checklist.map((item) => (item.id === itemId ? { ...item, done } : item));
    await ctx.db.patch('applications', applicationId, { checklist });

    return ok(null);
  },
});

/** Deletes the application and its timeline together. */
export const remove = mutation({
  args: removeApplicationArgs,
  returns: resultOf(v.null()),
  handler: async (ctx, { applicationId }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const application = await ownedApplication(ctx, owner, applicationId);
    if (!application) return err('NOT_FOUND');

    await deleteTimeline(ctx, applicationId);
    await ctx.db.delete('applications', applicationId);
    return ok(null);
  },
});
