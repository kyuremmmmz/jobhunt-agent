import type { Doc } from '../_generated/dataModel';

export function toJobMatchSummary(doc: Doc<'jobMatches'>) {
  return {
    id: doc._id,
    title: doc.job.title,
    company: doc.job.company ?? 'Unknown company',
    workArrangement: doc.job.workArrangement,
    salary: doc.job.salary,
    matchScore: doc.matchScore,
    eligibility: doc.eligibility,
  };
}
