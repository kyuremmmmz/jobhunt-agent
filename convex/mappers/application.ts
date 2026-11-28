import type { Doc } from '../_generated/dataModel';

export function toApplicationSummary(doc: Doc<'applications'>) {
  return { id: doc._id, role: doc.role, company: doc.company, stage: doc.stage };
}

export function toInterview(interview: NonNullable<Doc<'applications'>['interview']>) {
  const { id, title, company, startsAt, endsAt, timeZone } = interview;
  return { id, title, company, startsAt, endsAt, timeZone };
}
