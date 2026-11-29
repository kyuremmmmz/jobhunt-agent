import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { zodToConvexFields } from 'convex-helpers/server/zod4';
import { jobMatchSchema } from '../src/shared/schemas/job-match';
import { applicationDetail, timelineEvent } from './applications/model';
import { jobPostingInput } from './jobPostings/model';
import { settingsInput, storedResume } from './settings/model';

// Import direction: schema -> model -> lib.

// Future authenticated functions derive ownership from the identity's tokenIdentifier.
const ownerTokenIdentifier = v.string();
const nullableTimestamp = v.union(v.number(), v.null());

export default defineSchema({
  jobMatches: defineTable({
    ...zodToConvexFields(jobMatchSchema.shape),
    ownerTokenIdentifier,
    dedupeKey: v.string(),
    saved: v.boolean(),
    reviewedAt: nullableTimestamp,
    expiresAt: nullableTimestamp,
  })
    .index('by_ownerTokenIdentifier_and_matchScore', ['ownerTokenIdentifier', 'matchScore'])
    .index('by_ownerTokenIdentifier_and_saved_and_expiresAt', ['ownerTokenIdentifier', 'saved', 'expiresAt'])
    .index('by_ownerTokenIdentifier_and_dedupeKey', ['ownerTokenIdentifier', 'dedupeKey']),

  applications: defineTable(applicationDetail.omit('id', 'timeline').extend({ ownerTokenIdentifier }))
    .index('by_ownerTokenIdentifier', ['ownerTokenIdentifier'])
    .index('by_ownerTokenIdentifier_and_stage', ['ownerTokenIdentifier', 'stage']),

  // Shared, not owner-scoped: postings are public data and the cron has no signed-in user.
  jobPostings: defineTable(jobPostingInput.extend({ firstSeenAt: v.number() }))
    .index('by_source_and_externalId', ['source', 'externalId'])
    .index('by_postedAt', ['postedAt']),

  // One row per owner.
  settings: defineTable(settingsInput.extend({
    ownerTokenIdentifier,
    resume: v.union(storedResume, v.null()),
  })).index('by_ownerTokenIdentifier', ['ownerTokenIdentifier']),

  applicationTimelineEvents: defineTable(timelineEvent.omit('id').extend({
    applicationId: v.id('applications'),
  })).index('by_applicationId', ['applicationId']),
});
