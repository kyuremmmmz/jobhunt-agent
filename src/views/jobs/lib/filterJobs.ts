import type { JobMatchDetail } from '@/entities/job';

export type JobsTab = 'postings' | 'all' | 'saved';
export type JobsSort = 'match' | 'company';
export type JobsFilters = { eligibleOnly: boolean; remoteOnly: boolean };

export type JobsCriteria = {
  query: string;
  location: string;
  filters: JobsFilters;
  tab: JobsTab;
  sort: JobsSort;
  savedIds: ReadonlySet<string>;
};

function includes(haystack: string, needle: string) {
  return haystack.toLowerCase().includes(needle.trim().toLowerCase());
}

function matches(job: JobMatchDetail, criteria: JobsCriteria) {
  const { query, location, filters, tab, savedIds } = criteria;
  if (tab === 'saved' && !savedIds.has(job.id)) return false;
  if (filters.eligibleOnly && job.eligibility !== 'ELIGIBLE') return false;
  if (filters.remoteOnly && !includes(job.workArrangement, 'remote')) return false;
  if (location && !includes(job.workArrangement, location)) return false;
  if (!query) return true;
  return [job.title, job.company, ...job.matchedSkills].some((text) => includes(text, query));
}

export function filterJobs(jobs: JobMatchDetail[], criteria: JobsCriteria) {
  const visible = jobs.filter((job) => matches(job, criteria));
  return criteria.sort === 'match'
    ? visible.toSorted((a, b) => b.matchScore - a.matchScore)
    : visible.toSorted((a, b) => a.company.localeCompare(b.company));
}
