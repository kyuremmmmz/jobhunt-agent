import type { JobPosting } from '@/entities/job';

export type PostingsCriteria = {
  query: string;
  location: string;
  remoteOnly: boolean;
};

function includes(haystack: string | null, needle: string): boolean {
  if (!haystack) return false;
  return haystack.toLowerCase().includes(needle.trim().toLowerCase());
}

// Many postings have no work mode, so fall back to the location text. A known mode wins.
function isRemote(posting: JobPosting): boolean {
  if (posting.workMode !== null) return posting.workMode === 'remote';
  return includes(posting.location, 'remote');
}

function matchesKeyword(posting: JobPosting, query: string): boolean {
  const fields = [posting.title, posting.company, ...posting.skills];
  return fields.some((text) => includes(text, query));
}

function matches(posting: JobPosting, criteria: PostingsCriteria): boolean {
  const { query, location, remoteOnly } = criteria;
  if (remoteOnly && !isRemote(posting)) return false;
  if (location.trim() && !includes(posting.location, location)) return false;
  if (query.trim() && !matchesKeyword(posting, query)) return false;
  return true;
}

export function filterPostings(postings: JobPosting[], criteria: PostingsCriteria): JobPosting[] {
  return postings.filter((posting) => matches(posting, criteria));
}
