import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { applicationDetail, jobMatchDetail, timelineEvent } from './contracts';

// Future authenticated functions derive ownership from the identity's tokenIdentifier.
const ownerTokenIdentifier = v.string();
const nullableTimestamp = v.union(v.number(), v.null());

export default defineSchema({
  jobMatches: defineTable(jobMatchDetail.omit('id').extend({
    ownerTokenIdentifier,
    saved: v.boolean(),
    reviewedAt: nullableTimestamp,
    expiresAt: nullableTimestamp,
  }))
    .index('by_ownerTokenIdentifier_and_matchScore', ['ownerTokenIdentifier', 'matchScore'])
    .index('by_ownerTokenIdentifier_and_saved_and_expiresAt', ['ownerTokenIdentifier', 'saved', 'expiresAt']),

  applications: defineTable(applicationDetail.omit('id', 'timeline').extend({ ownerTokenIdentifier }))
    .index('by_ownerTokenIdentifier', ['ownerTokenIdentifier'])
    .index('by_ownerTokenIdentifier_and_stage', ['ownerTokenIdentifier', 'stage']),

  applicationTimelineEvents: defineTable(timelineEvent.omit('id').extend({
    applicationId: v.id('applications'),
  })).index('by_applicationId', ['applicationId']),
});
