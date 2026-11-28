import { v, type Infer } from 'convex/values';
import { applicationSummary, interview, type ApplicationDoc } from '../applications/model';
import { jobMatchSummary, type JobMatchDoc } from '../jobMatches/model';

export const dashboardData = v.object({
  stats: v.object({
    matchesToReview: v.number(),
    newMatchesToday: v.number(),
    applications: v.number(),
    activeApplications: v.number(),
    interviews: v.number(),
    savedJobs: v.number(),
    savedJobsExpiring: v.number(),
  }),
  topMatches: v.array(jobMatchSummary),
  interviews: v.array(interview),
  applications: v.array(applicationSummary),
});

export type DashboardData = Infer<typeof dashboardData>;
export type DashboardStats = DashboardData['stats'];
export type Interview = DashboardData['interviews'][number];

export type DashboardInput = { matches: JobMatchDoc[]; applications: ApplicationDoc[]; now: number };
export type DashboardStatsInput = DashboardInput & { interviews: Interview[] };
