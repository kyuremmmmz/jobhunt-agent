import type { Infer } from 'convex/values';
import type { Doc } from '../_generated/dataModel';
import type { dashboardData } from '../validators/dashboard';
import { toApplicationSummary, toInterview } from './application';
import { toJobMatchSummary } from './jobMatch';

type DashboardData = Infer<typeof dashboardData>;
type Interview = DashboardData['interviews'][number];

const DAY_MS = 86_400_000;
const EXPIRING_DAYS = 7;
const TOP_MATCHES = 3;
const ACTIVE_APPLICATIONS = 5;

export function toUpcomingInterviews(applications: Doc<'applications'>[], now: number): Interview[] {
  return applications
    .flatMap((a) => (a.interview && Date.parse(a.interview.startsAt) >= now ? [a.interview] : []))
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    .map(toInterview);
}

export function toActiveApplications(applications: Doc<'applications'>[]) {
  return applications
    .filter((a) => a.stage !== 'CLOSED')
    .slice(0, ACTIVE_APPLICATIONS)
    .map(toApplicationSummary);
}

export function toDashboardStats({
  matches,
  applications,
  interviews,
  now,
}: {
  matches: Doc<'jobMatches'>[];
  applications: Doc<'applications'>[];
  interviews: Interview[];
  now: number;
}): DashboardData['stats'] {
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

export function toDashboard({
  matches,
  applications,
  now,
}: {
  matches: Doc<'jobMatches'>[];
  applications: Doc<'applications'>[];
  now: number;
}): DashboardData {
  const interviews = toUpcomingInterviews(applications, now);
  return {
    stats: toDashboardStats({ matches, applications, interviews, now }),
    topMatches: matches.slice(0, TOP_MATCHES).map(toJobMatchSummary),
    interviews,
    applications: toActiveApplications(applications),
  };
}
