import type { ApplicationDoc, ApplicationInterview } from '../types/docs';

export function toApplicationSummary(doc: ApplicationDoc) {
  return { id: doc._id, role: doc.role, company: doc.company, stage: doc.stage };
}

export function toInterview(interview: ApplicationInterview) {
  const { id, title, company, startsAt, endsAt, timeZone } = interview;
  return { id, title, company, startsAt, endsAt, timeZone };
}
