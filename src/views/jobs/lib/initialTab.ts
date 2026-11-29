import type { JobsTab } from './filterJobs';

/** A linked match opens the Matches tab; otherwise the page opens on new postings. */
export function initialTab(initialMatchId: string | null): JobsTab {
  return initialMatchId ? 'all' : 'postings';
}
