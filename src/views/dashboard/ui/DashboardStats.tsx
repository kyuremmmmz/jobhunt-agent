import type { Interview } from '@/entities/application';
import { formatMonthDay } from '@/shared/lib/date';
import { StatCard } from '@/shared/ui';
import type { DashboardStats as Stats } from '../model/types';

type DashboardStatsProps = {
  stats: Stats;
  nextInterview?: Interview;
};

export function DashboardStats({ stats, nextInterview }: DashboardStatsProps) {
  const next = nextInterview && formatMonthDay(nextInterview.startsAt, nextInterview.timeZone);

  return (
    <dl className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
      <StatCard
        label="Matches to review"
        value={stats.matchesToReview}
        caption={`+${stats.newMatchesToday} today`}
        captionTone="positive"
      />
      <StatCard
        label="Applications"
        value={stats.applications}
        caption={`${stats.activeApplications} active`}
      />
      <StatCard
        label="Interviews"
        value={stats.interviews}
        caption={next && `Next: ${next.month} ${next.day}`}
        captionTone="info"
      />
      <StatCard
        label="Saved jobs"
        value={stats.savedJobs}
        caption={`${stats.savedJobsExpiring} expiring`}
      />
    </dl>
  );
}
