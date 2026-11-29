import { zodToConvex } from 'convex-helpers/server/zod4';
import { v, type Infer } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import { jobMatchSchema } from '../../src/shared/schemas/job-match';

export type JobMatchDoc = Doc<'jobMatches'>;
export type JobMatchId = Id<'jobMatches'>;

export const jobMatchInput = zodToConvex(jobMatchSchema);

export const eligibility = jobMatchInput.fields.eligibility;

export const jobMatchSummary = v.object({
  id: v.id('jobMatches'),
  title: v.string(),
  company: v.string(),
  workArrangement: v.string(),
  salary: jobMatchInput.fields.job.fields.salary,
  matchScore: v.number(),
  eligibility,
});

// What the Jobs page shows for one match (list card + detail panel).
export const jobMatchCard = jobMatchSummary.extend({
  employmentType: jobMatchInput.fields.job.fields.employmentType,
  confidence: jobMatchInput.fields.confidence,
  summary: v.string(),
  reasoning: v.string(),
  criteria: jobMatchInput.fields.criteria,
  matchedSkills: v.array(v.string()),
  missingRequiredSkills: v.array(v.string()),
  missingPreferredSkills: v.array(v.string()),
  saved: v.boolean(),
});

export type JobMatchCard = Infer<typeof jobMatchCard>;

export const removeJobMatchArgs = v.object({
  jobMatchId: v.id('jobMatches'),
});

export const setJobSavedArgs = v.object({ jobMatchId: v.id('jobMatches'), saved: v.boolean() });
