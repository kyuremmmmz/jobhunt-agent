import { DEMO_DASHBOARD } from '../config/demoData';
import type { DashboardData } from './types';

// Backend handoff point: replace the demo data with Convex queries that return DashboardData.
export function useDashboard(): DashboardData {
  return DEMO_DASHBOARD;
}
