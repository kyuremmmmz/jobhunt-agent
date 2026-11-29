'use client';

import { useConvexAuth, useQuery } from 'convex/react';
import { api } from '@/shared/api/convex';
import { toQueryState } from '@/shared/lib/toQueryState';
import type { QueryState } from '@/shared/model/queryState';
import type { ApplicationDetail } from '../model/types';

export type ApplicationsState = QueryState<ApplicationDetail[]>;

/** The owner's applications, newest first, each with its timeline. */
export function useApplications(): ApplicationsState {
  const auth = useConvexAuth();
  const result = useQuery(api.applications.queries.list, auth.isAuthenticated ? {} : 'skip');
  return toQueryState(auth, result);
}
