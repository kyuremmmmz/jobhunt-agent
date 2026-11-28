import { v, type Infer } from 'convex/values';
import type { QueryCtx } from '../_generated/server';
import { applicationSummary, interview, toApplicationSummary, toInterview, type ApplicationDoc } from '../applications/model';
import { jobMatchSummary, toJobMatchSummary, type JobMatchDoc } from '../jobMatches/model';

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

const READ_LIMIT = 500;
const DAY_MS = 86_400_000;
const EXPIRING_DAYS = 7;
const TOP_MATCHES = 3;
const ACTIVE_APPLICATIONS = 5;

export function toUpcomingInterviews(applications: ApplicationDoc[], now: number): Interview[] {
  return applications
    .flatMap((a) => (a.interview && Date.parse(a.interview.startsAt) >= now ? [a.interview] : []))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    .map(toInterview);
}

export function toActiveApplications(applications: ApplicationDoc[]) {
  return applications
    .filter((a) => a.stage !== 'CLOSED')
    .slice(0, ACTIVE_APPLICATIONS)
    .map(toApplicationSummary);
}

export function toDashboardStats({ matches, applications, interviews, now }: DashboardStatsInput): DashboardStats {
  return {
    matchesToReview: matches.filter((m) => m.reviewedAt === null).length,
    newMatchesToday: matches.filter((m) => m._creationTime >= now - DAY_MS).length,
    applications: applications.length,
    activeApplications: applications.filter((a) => a.stage !== 'SAVED' && a.stage !== 'CLOSED').length,
    interviews: interviews.length,
    savedJobs: matches.filter((m) => m.saved).length,
    savedJobsExpiring: matches.filter(
      (m) => m.saved && m.expiresAt !== null && m.expiresAt >= now && m.expiresAt <= now + EXPIRING_DAYS * DAY_MS,
    ).length,
  };
}

export function toDashboard({ matches, applications, now }: DashboardInput): DashboardData {
  const interviews = toUpcomingInterviews(applications, now);
  return {
    stats: toDashboardStats({ matches, applications, interviews, now }),
    topMatches: matches.slice(0, TOP_MATCHES).map(toJobMatchSummary),
    interviews,
    applications: toActiveApplications(applications),
  };
}

export async function getDashboard(ctx: QueryCtx, owner: string, now: number) {
  const matches = await ctx.db
    .query('jobMatches')
    .withIndex('by_ownerTokenIdentifier_and_matchScore', (q) => q.eq('ownerTokenIdentifier', owner))
    .order('desc')
    .take(READ_LIMIT);
  const applications = await ctx.db
    .query('applications')
    .withIndex('by_ownerTokenIdentifier', (q) => q.eq('ownerTokenIdentifier', owner))
    .order('desc')
    .take(READ_LIMIT);
  return toDashboard({ matches, applications, now });
}
