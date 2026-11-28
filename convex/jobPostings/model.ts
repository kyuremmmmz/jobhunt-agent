import { v, type Infer } from 'convex/values';
import type { Doc, Id } from '../_generated/dataModel';
import { nullableString } from '../lib/validators';

export const workMode = v.union(
  v.literal('remote'),
  v.literal('hybrid'),
  v.literal('onsite'),
  v.null(),
);

export const jobSource = v.literal('freehire');

export const jobPostingInput = v.object({
  source: jobSource,
  externalId: v.string(),
  title: v.string(),
  company: v.string(),
  location: nullableString,
  countries: v.array(v.string()),
  workMode,
  employmentType: nullableString,
  skills: v.array(v.string()),
  applyUrl: v.string(),
  postedAt: v.number(),
});

export const upsertResult = v.object({
  inserted: v.number(),
  updated: v.number(),
});

export type JobPostingDoc = Doc<'jobPostings'>;
export type JobPostingId = Id<'jobPostings'>;
export type JobPostingInput = Infer<typeof jobPostingInput>;
export type WorkMode = Infer<typeof workMode>;
export type UpsertResult = Infer<typeof upsertResult>;
export type UpsertOutcome = 'inserted' | 'updated';

export type ParsedPostings = {
  postings: JobPostingInput[];
  skipped: number;
};

export type FetchSummary = {
  keywords: string[];
  fetched: number;
  inserted: number;
  updated: number;
  skipped: number;
  failedKeywords: string[];
};
