import type { ApplicationSummary, Interview } from '@/entities/application';
import type { JobMatchSummary } from '@/entities/job';

export type DashboardStats = {
  matchesToReview: number;
  newMatchesToday: number;
  applications: number;
  activeApplications: number;
  interviews: number;
  savedJobs: number;
  savedJobsExpiring: number;
};

export type DashboardData = {
  isDemo: boolean;
  stats: DashboardStats;
  topMatches: JobMatchSummary[];
  interviews: Interview[];
  applications: ApplicationSummary[];
  companion: {
    tip: string;
    quickActions: string[];
  };
};
