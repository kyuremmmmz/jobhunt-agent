// Structural copy of convex/lib/result.ts Result, as the client receives it.
export type QueryResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export type ConvexAuthState = {
  isLoading: boolean;
  isAuthenticated: boolean;
};

export type QueryState<T> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: T };
