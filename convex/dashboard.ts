import { v } from 'convex/values';
import { query } from './_generated/server';
import { dashboardData } from './contracts';
import { requireOwner } from './lib/auth';

const DAY_MS = 86_400_000;
const LIMIT = 500;

export const get = query({
  args: { now: v.number() },
  returns: dashboardData,
  handler: async (ctx, args) => {
    const owner = await requireOwner(ctx);
    const now = args.now;

    const topRows = await ctx.db
      .query('jobMatches')
      .withIndex('by_ownerTokenIdentifier_and_matchScore', (q) => q.eq('ownerTokenIdentifier', owner))
      .order('desc')
      .take(3);
    const matches = await ctx.db
      .query('jobMatches')
      .withIndex('by_ownerTokenIdentifier_and_matchScore', (q) => q.eq('ownerTokenIdentifier', owner))
      .take(LIMIT);
    const apps = await ctx.db
      .query('applications')
      .withIndex('by_ownerTokenIdentifier', (q) => q.eq('ownerTokenIdentifier', owner))
      .order('desc')
      .take(LIMIT);

    const upcoming = apps
      .flatMap((a) => (a.interview && Date.parse(a.interview.startsAt) >= now ? [a.interview] : []))
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
      .map(({ id, title, company, startsAt, endsAt, timeZone }) => ({ id, title, company, startsAt, endsAt, timeZone }));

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
      topMatches: topRows.map((m) => ({
        id: m._id,
        title: m.job.title,
        company: m.job.company ?? 'Unknown company',
        workArrangement: m.job.workArrangement,
        salary: m.job.salary,
        matchScore: m.matchScore,
        eligibility: m.eligibility,
      })),
      interviews: upcoming,
      applications: apps
        .filter((a) => a.stage !== 'CLOSED')
        .slice(0, 5)
        .map((a) => ({ id: a._id, role: a.role, company: a.company, stage: a.stage })),
    };
  },
});
