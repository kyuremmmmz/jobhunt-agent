'use client';

import { useConvexAuth, usePaginatedQuery } from 'convex/react';
import { api } from '@/shared/api/convex';
import { POSTINGS_PAGE_SIZE } from '../config/postings';
import type { JobPostingsState } from '../model/types';

/** Newest postings, a page at a time. Skipped until signed in. */
export function useJobPostings(): JobPostingsState {
  const auth = useConvexAuth();
  const args = auth.isAuthenticated ? {} : 'skip';
  const { results, status, loadMore } = usePaginatedQuery(api.jobPostings.queries.list, args, {
    initialNumItems: POSTINGS_PAGE_SIZE,
  });

  return {
    postings: results,
    status,
    loadMore: () => loadMore(POSTINGS_PAGE_SIZE),
  };
}
