import { v } from 'convex/values';
import { applicationSummary, interview } from './application';
import { jobMatchSummary } from './jobMatch';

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
