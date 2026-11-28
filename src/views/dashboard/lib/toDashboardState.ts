import type { DashboardQueryResult, DashboardState } from '../model/types';

type AuthState = { isLoading: boolean; isAuthenticated: boolean };

/**
 * Maps Convex auth state and the raw query result (undefined while loading) to the page state.
 * A finished-but-failed Convex auth is an error, not an endless skeleton.
 */
export function toDashboardState(
  { isLoading, isAuthenticated }: AuthState,
  result: DashboardQueryResult | undefined,
): DashboardState {
  if (isLoading) return { status: 'loading' };
  if (!isAuthenticated) return { status: 'error' };
  if (result === undefined) return { status: 'loading' };
  if (!result.ok) return { status: 'error' };
  return { status: 'ready', data: result.data };
}
