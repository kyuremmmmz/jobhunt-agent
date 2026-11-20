export type ApplicationStage =
  | 'SAVED'
  | 'PREPARING'
  | 'APPLIED'
  | 'SCREENING'
  | 'INTERVIEWING'
  | 'OFFER'
  | 'CLOSED';

export type ApplicationSummary = {
  id: string;
  role: string;
  company: string;
  stage: ApplicationStage;
};

export type Interview = {
  id: string;
  title: string;
  company: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
};

export type ChecklistItem = { id: string; label: string; done: boolean };

export type TimelineEvent = { id: string; label: string; at: string };

export type ApplicationDetail = ApplicationSummary & {
  /** null until the user has actually applied. */
  appliedAt: string | null;
  nextAction: { label: string; dueAt: string | null } | null;
  interview: (Interview & { meetingUrl: string | null }) | null;
  checklist: ChecklistItem[];
  /** Newest first. */
  timeline: TimelineEvent[];
};
