import { v } from 'convex/values';
import type { Doc } from '../_generated/dataModel';
import { applicationStage, applicationSummary, checklistItem } from '../schema';

export type ApplicationDoc = Doc<'applications'>;
export type ApplicationInterview = NonNullable<ApplicationDoc['interview']>;

export const createApplicationArgs = applicationSummary.omit('id');
export const setApplicationStageArgs = v.object({ applicationId: v.id('applications'), stage: applicationStage });
export const setChecklistItemDoneArgs = v.object({
  applicationId: v.id('applications'),
  itemId: checklistItem.fields.id,
  done: v.boolean(),
});

export function toApplicationSummary(doc: ApplicationDoc) {
  return { id: doc._id, role: doc.role, company: doc.company, stage: doc.stage };
}

export function toInterview(interview: ApplicationInterview) {
  const { id, title, company, startsAt, endsAt, timeZone } = interview;
  return { id, title, company, startsAt, endsAt, timeZone };
}
