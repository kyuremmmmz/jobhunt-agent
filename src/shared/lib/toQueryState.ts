import type { ConvexAuthState, QueryResult, QueryState } from '../model/queryState';

/**
 * Convex auth + a Result-returning query (undefined while loading) → page state.
 * Finished-but-failed auth is an error, not an endless skeleton.
 */
export function toQueryState<T>(auth: ConvexAuthState, result: QueryResult<T> | undefined): QueryState<T> {
  if (auth.isLoading) return { status: 'loading' };
  if (!auth.isAuthenticated) return { status: 'error' };
  if (result === undefined) return { status: 'loading' };
  if (!result.ok) return { status: 'error' };
  return { status: 'ready', data: result.data };
}
