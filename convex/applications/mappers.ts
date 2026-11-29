import type { ApplicationDetail, ApplicationDoc, ApplicationInterview, TimelineEventDoc } from './model';

export function toApplicationSummary(doc: ApplicationDoc) {
  return { id: doc._id, role: doc.role, company: doc.company, stage: doc.stage };
}

export function toInterview(interview: ApplicationInterview) {
  const { id, title, company, startsAt, endsAt, timeZone } = interview;
  return { id, title, company, startsAt, endsAt, timeZone };
}

export function toApplicationDetail(doc: ApplicationDoc, events: TimelineEventDoc[]): ApplicationDetail {
  return {
    id: doc._id,
    role: doc.role,
    company: doc.company,
    stage: doc.stage,
    appliedAt: doc.appliedAt,
    nextAction: doc.nextAction,
    interview: doc.interview,
    checklist: doc.checklist,
    timeline: events.map((event) => ({
      id: event._id,
      label: event.label,
      at: event.at,
    })),
  };
}
