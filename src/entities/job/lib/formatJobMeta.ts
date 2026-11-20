import type { JobMatchSummary } from '../model/types';

/** "Company · Arrangement · Salary": the one-line metadata used wherever a role is listed. */
export function formatJobMeta(job: Pick<JobMatchSummary, 'company' | 'workArrangement' | 'salary'>) {
  return [job.company, job.workArrangement, job.salary ?? 'Salary not provided'].join(' · ');
}
