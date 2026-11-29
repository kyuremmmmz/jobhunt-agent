'use client';

import { useConvexAuth, useQuery } from 'convex/react';
import { api } from '@/shared/api/convex';
import { toQueryState } from '@/shared/lib/toQueryState';
import type { QueryState } from '@/shared/model/queryState';
import type { JobMatch } from '../model/types';

export type JobMatchesState = QueryState<JobMatch[]>;

/** The owner's saved matches, highest score first. */
export function useJobMatches(): JobMatchesState {
  const auth = useConvexAuth();
  const result = useQuery(api.jobMatches.queries.list, auth.isAuthenticated ? {} : 'skip');
  return toQueryState(auth, result);
}
