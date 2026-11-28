import type { Infer } from 'convex/values';
import type { dashboardData } from '../validators/dashboard';
import type { ApplicationDoc, JobMatchDoc } from './docs';

export type DashboardData = Infer<typeof dashboardData>;
export type DashboardStats = DashboardData['stats'];
export type Interview = DashboardData['interviews'][number];

export type DashboardInput = { matches: JobMatchDoc[]; applications: ApplicationDoc[]; now: number };
export type DashboardStatsInput = DashboardInput & { interviews: Interview[] };
