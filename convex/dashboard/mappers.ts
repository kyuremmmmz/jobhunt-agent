import { toApplicationSummary, toInterview } from '../applications/mappers';
import type { ApplicationDoc } from '../applications/model';
import { toJobMatchSummary } from '../jobMatches/mappers';
import { toJobPostingCard } from '../jobPostings/mappers';
import type { DashboardData, DashboardInput, DashboardStats, DashboardStatsInput, Interview } from './model';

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

export function toDashboardStats({ matches, applications, interviews, postingsToday, now }: DashboardStatsInput): DashboardStats {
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
    newPostingsToday: postingsToday,
  };
}

export function toDashboard(input: DashboardInput): DashboardData {
  const { matches, applications, latestPostings, now } = input;
  const interviews = toUpcomingInterviews(applications, now);
  return {
    stats: toDashboardStats({ ...input, interviews }),
    topMatches: matches.slice(0, TOP_MATCHES).map(toJobMatchSummary),
    interviews,
    applications: toActiveApplications(applications),
    latestPostings: latestPostings.map(toJobPostingCard),
  };
}
