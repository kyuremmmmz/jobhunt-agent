import { zodToConvex } from 'convex-helpers/server/zod4';
import { v } from 'convex/values';
import { jobMatchSchema } from '../../src/shared/schemas/job-match';

const eligibility = v.union(
  v.literal('ELIGIBLE'),
  v.literal('POTENTIALLY_ELIGIBLE'),
  v.literal('NOT_ELIGIBLE'),
);

export const jobMatchInput = zodToConvex(jobMatchSchema);

export const jobMatchSummary = v.object({
  id: v.id('jobMatches'),
  title: v.string(),
  company: v.string(),
  workArrangement: v.string(),
  salary: v.union(v.string(), v.null()),
  matchScore: v.number(),
  eligibility,
});

export const setJobSavedArgs = v.object({ jobMatchId: v.id('jobMatches'), saved: v.boolean() });
