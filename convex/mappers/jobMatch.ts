import type { JobMatchDoc } from '../types/docs';

export function toJobMatchSummary(doc: JobMatchDoc) {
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
