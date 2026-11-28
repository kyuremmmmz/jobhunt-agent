import type { FunctionReturnType } from 'convex/server';
import type { api } from '@/shared/api/convex';

export type DashboardQueryResult = FunctionReturnType<typeof api.dashboard.queries.get>;

export type DashboardData = Extract<DashboardQueryResult, { ok: true }>['data'];

export type DashboardStats = DashboardData['stats'];

export type DashboardState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; data: DashboardData };
