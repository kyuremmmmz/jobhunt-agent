'use client';

import Link from 'next/link';
import { SearchCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DemoDataTag, PageHeader } from '@/shared/ui';
import { useDashboard } from '../hooks/useDashboard';
import { AICompanion } from './AICompanion';
import { ApplicationProgress } from './ApplicationProgress';
import { DashboardStats } from './DashboardStats';
import { TopMatches } from './TopMatches';
import { UpcomingInterviews } from './UpcomingInterviews';

export function DashboardPage() {
  const { isDemo, stats, topMatches, interviews, applications, companion } = useDashboard();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Dashboard"
        description={`Your agent found ${stats.newMatchesToday} new matches since yesterday.`}
        actions={
          <>
            {isDemo && <DemoDataTag />}
            <Button asChild size="lg">
              <Link href="/jobs">
                <SearchCheck data-icon="inline-start" aria-hidden />
                Find matches
              </Link>
            </Button>
          </>
        }
      />
      <DashboardStats stats={stats} nextInterview={interviews[0]} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_400px] xl:grid-rows-[auto_1fr]">
        <TopMatches matches={topMatches} />
        <AICompanion
          tip={companion.tip}
          quickActions={companion.quickActions}
          className="xl:row-span-2"
        />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <UpcomingInterviews interviews={interviews} />
          <ApplicationProgress applications={applications} />
        </div>
      </div>
    </div>
  );
}
