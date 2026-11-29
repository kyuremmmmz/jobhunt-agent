import { v, type Infer } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import { nullableString } from '../lib/validators';

export type ApplicationDoc = Doc<'applications'>;
export type ApplicationId = Id<'applications'>;
export type TimelineEventDoc = Doc<'applicationTimelineEvents'>;
export type ApplicationInterview = NonNullable<ApplicationDoc['interview']>;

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

export type ApplicationDetail = Infer<typeof applicationDetail>;
export type ApplicationStage = Infer<typeof applicationStage>;

export const createApplicationArgs = applicationSummary.omit('id');
export const removeApplicationArgs = v.object({
  applicationId: v.id('applications'),
});

export const setApplicationStageArgs = v.object({ applicationId: v.id('applications'), stage: applicationStage });
export const setChecklistItemDoneArgs = v.object({
  applicationId: v.id('applications'),
  itemId: checklistItem.fields.id,
  done: v.boolean(),
});
