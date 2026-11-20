import { v } from 'convex/values';

const nullableString = v.union(v.string(), v.null());
const criterionScore = v.union(v.number(), v.null());

const eligibility = v.union(
  v.literal('ELIGIBLE'),
  v.literal('POTENTIALLY_ELIGIBLE'),
  v.literal('NOT_ELIGIBLE'),
);

const confidence = v.union(v.literal('HIGH'), v.literal('MEDIUM'), v.literal('LOW'));

const matchCriteria = v.object({
  skills: criterionScore,
  experience: criterionScore,
  salary: criterionScore,
  workArrangement: criterionScore,
  careerAlignment: criterionScore,
});

export const jobMatchSummary = v.object({
  id: v.id('jobMatches'),
  title: v.string(),
  company: v.string(),
  workArrangement: v.string(),
  salary: nullableString,
  matchScore: v.number(),
  eligibility,
});

export const jobMatchDetail = jobMatchSummary.extend({
  employmentType: v.string(),
  confidence,
  summary: v.string(),
  reasoning: v.string(),
  criteria: matchCriteria,
  matchedSkills: v.array(v.string()),
  missingRequiredSkills: v.array(v.string()),
  missingPreferredSkills: v.array(v.string()),
});

export const jobsBrowserData = v.object({
  jobs: v.array(jobMatchDetail),
  savedJobIds: v.array(jobMatchSummary.fields.id),
});

const applicationStage = v.union(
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

const interview = v.object({
  id: v.string(),
  title: v.string(),
  company: v.string(),
  startsAt: v.string(),
  endsAt: v.string(),
  timeZone: v.string(),
});

const checklistItem = v.object({ id: v.string(), label: v.string(), done: v.boolean() });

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

export const dashboardData = v.object({
  stats: v.object({
    matchesToReview: v.number(),
    newMatchesToday: v.number(),
    applications: v.number(),
    activeApplications: v.number(),
    interviews: v.number(),
    savedJobs: v.number(),
    savedJobsExpiring: v.number(),
  }),
  topMatches: v.array(jobMatchSummary),
  interviews: v.array(interview),
  applications: v.array(applicationSummary),
  companion: v.object({ tip: v.string(), quickActions: v.array(v.string()) }),
});

export const setJobSavedArgs = v.object({ jobMatchId: v.id('jobMatches'), saved: v.boolean() });
export const createApplicationArgs = applicationSummary.omit('id');
export const setApplicationStageArgs = v.object({ applicationId: v.id('applications'), stage: applicationStage });
export const setChecklistItemDoneArgs = v.object({
  applicationId: v.id('applications'),
  itemId: checklistItem.fields.id,
  done: v.boolean(),
});
