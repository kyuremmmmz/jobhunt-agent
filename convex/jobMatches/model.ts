import { zodToConvex } from 'convex-helpers/server/zod4';
import { v } from 'convex/values';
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

export const setJobSavedArgs = v.object({ jobMatchId: v.id('jobMatches'), saved: v.boolean() });
