import type { Infer } from 'convex/values';
import type { QueryCtx } from '../_generated/server';
import { toApplicationSummary, toInterview } from '../mappers/application';
import { toJobMatchSummary } from '../mappers/jobMatch';
import type { dashboardData } from '../validators/dashboard';

type DashboardData = Infer<typeof dashboardData>;

const DAY_MS = 86_400_000;
const LIMIT = 500;

export async function getDashboard(ctx: QueryCtx, owner: string, now: number): Promise<DashboardData> {
  const matches = await ctx.db
    .query('jobMatches')
    .withIndex('by_ownerTokenIdentifier_and_matchScore', (q) => q.eq('ownerTokenIdentifier', owner))
    .order('desc')
    .take(LIMIT);
  const apps = await ctx.db
    .query('applications')
    .withIndex('by_ownerTokenIdentifier', (q) => q.eq('ownerTokenIdentifier', owner))
    .order('desc')
    .take(LIMIT);

  const upcoming = apps
    .flatMap((a) => (a.interview && Date.parse(a.interview.startsAt) >= now ? [a.interview] : []))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    .map(toInterview);

  return {
    stats: {
      matchesToReview: matches.filter((m) => m.reviewedAt === null).length,
      newMatchesToday: matches.filter((m) => m._creationTime >= now - DAY_MS).length,
      applications: apps.length,
      activeApplications: apps.filter((a) => a.stage !== 'SAVED' && a.stage !== 'CLOSED').length,
      interviews: upcoming.length,
      savedJobs: matches.filter((m) => m.saved).length,
      savedJobsExpiring: matches.filter(
        (m) => m.saved && m.expiresAt !== null && m.expiresAt >= now && m.expiresAt <= now + 7 * DAY_MS,
      ).length,
    },
    topMatches: matches.slice(0, 3).map(toJobMatchSummary),
    interviews: upcoming,
    applications: apps
      .filter((a) => a.stage !== 'CLOSED')
      .slice(0, 5)
      .map(toApplicationSummary),
  };
}
