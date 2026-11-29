'use client';

import { useConvexAuth, useQuery } from 'convex/react';
import { api } from '@/shared/api/convex';
import { toQueryState } from '@/shared/lib/toQueryState';
import type { QueryState } from '@/shared/model/queryState';
import type { Settings } from '../model/types';

/** null data means nothing has been saved yet. */
export type SettingsState = QueryState<Settings | null>;

export function useSettings(): SettingsState {
  const auth = useConvexAuth();
  const result = useQuery(api.settings.queries.get, auth.isAuthenticated ? {} : 'skip');
  return toQueryState(auth, result);
}
