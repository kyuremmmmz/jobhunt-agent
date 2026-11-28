import type { DashboardQueryResult, DashboardState } from '../model/types';

/** Maps the raw Convex query result (undefined while loading) to the page state. */
export function toDashboardState(result: DashboardQueryResult | undefined): DashboardState {
  if (result === undefined) return { status: 'loading' };
  if (!result.ok) return { status: 'error' };
  return { status: 'ready', data: result.data };
}
