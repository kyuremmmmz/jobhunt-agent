import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';
import { zodToConvexFields } from 'convex-helpers/server/zod4';
import { jobMatchSchema } from '../src/shared/schemas/job-match';

// Future authenticated functions derive ownership from the identity's tokenIdentifier.
const ownerTokenIdentifier = v.string();
const nullableTimestamp = v.union(v.number(), v.null());

// Shared validators. Model files import these from here; schema.ts never imports model files.
export const nullableString = v.union(v.string(), v.null());

export const eligibility = v.union(
  v.literal('ELIGIBLE'),
  v.literal('POTENTIALLY_ELIGIBLE'),
  v.literal('NOT_ELIGIBLE'),
);

export const applicationStage = v.union(
  v.literal('SAVED'),
  v.literal('PREPARING'),
  v.literal('APPLIED'),
  v.literal('SCREENING'),
  v.literal('INTERVIEWING'),
  v.literal('OFFER'),
  v.literal('CLOSED'),
);

export const applicationSummary = v.object({
  id: v.id('applications'),
  role: v.string(),
  company: v.string(),
  stage: applicationStage,
});

export const interview = v.object({
  id: v.string(),
  title: v.string(),
  company: v.string(),
  startsAt: v.string(),
  endsAt: v.string(),
  timeZone: v.string(),
});

export const checklistItem = v.object({ id: v.string(), label: v.string(), done: v.boolean() });

export const timelineEvent = v.object({
  id: v.id('applicationTimelineEvents'),
  label: v.string(),
  at: v.string(),
});

export const applicationDetail = applicationSummary.extend({
  appliedAt: nullableString,
  nextAction: v.union(v.object({ label: v.string(), dueAt: nullableString }), v.null()),
  interview: v.union(interview.extend({ meetingUrl: nullableString }), v.null()),
  checklist: v.array(checklistItem),
  timeline: v.array(timelineEvent),
});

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

  applicationTimelineEvents: defineTable(timelineEvent.omit('id').extend({
    applicationId: v.id('applications'),
  })).index('by_applicationId', ['applicationId']),
});
