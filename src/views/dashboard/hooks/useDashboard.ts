'use client';

import { useState } from 'react';
import { useConvexAuth, useQuery } from 'convex/react';
import { api } from '@/shared/api/convex';
import { toDashboardState } from '../lib/toDashboardState';
import type { DashboardState } from '../model/types';

export function useDashboard(): DashboardState {
  // Stable per mount: Convex queries can't read the clock, and a new `now`
  // per render would resubscribe the query every render.
  const [now] = useState(() => Date.now());
  const auth = useConvexAuth();
  const result = useQuery(api.dashboard.queries.get, auth.isAuthenticated ? { now } : 'skip');
  return toDashboardState(auth, result);
}
