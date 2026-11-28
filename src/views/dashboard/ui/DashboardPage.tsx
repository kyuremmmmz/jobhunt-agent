'use client';

import Link from 'next/link';
import { SearchCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/shared/ui';
import { SIGN_IN_PATH } from '@/shared/lib/decideAccess';
import { COMPANION_QUICK_ACTIONS, COMPANION_TIP } from '../config/companion';
import { useDashboard } from '../hooks/useDashboard';
import { describeNewMatches } from '../lib/describeNewMatches';
import { AICompanion } from './AICompanion';
import { ApplicationProgress } from './ApplicationProgress';
import { DashboardSkeleton } from './DashboardSkeleton';
import { DashboardStats } from './DashboardStats';
import { TopMatches } from './TopMatches';
import { UpcomingInterviews } from './UpcomingInterviews';

export function DashboardPage() {
  const state = useDashboard();

  if (state.status === 'loading') return <DashboardSkeleton />;
  if (state.status === 'error') {
    return (
      <div className="flex flex-col gap-6">
        <PageHeader title="Dashboard" description="Your matches and applications at a glance." />
        <p role="alert" className="rounded-panel border bg-card p-6 text-sm shadow-card">
          Couldn&apos;t load your dashboard.{' '}
          <Link href={SIGN_IN_PATH} className="font-medium text-primary underline-offset-4 hover:underline">
            Try signing in again.
          </Link>
        </p>
      </div>
    );
  }

  const { stats, topMatches, interviews, applications } = state.data;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Dashboard"
        description={describeNewMatches(stats.newMatchesToday)}
        actions={
          <Button render={<Link href="/jobs" />} size="lg">
            <SearchCheck data-icon="inline-start" aria-hidden />
            Find matches
          </Button>
        }
      />
      <DashboardStats stats={stats} nextInterview={interviews[0]} />
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_400px] xl:grid-rows-[auto_1fr]">
        <TopMatches matches={topMatches} />
        <AICompanion
          tip={COMPANION_TIP}
          quickActions={COMPANION_QUICK_ACTIONS}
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
