'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { DemoDataTag, PageHeader } from '@/shared/ui';
import { JobsBrowser } from './JobsBrowser';

// Re-keyed on URL change so a new top-bar search or "View match" link resets local state.
function JobsBrowserFromUrl() {
  const params = useSearchParams();
  return (
    <JobsBrowser
      key={params.toString()}
      initialQuery={params.get('q') ?? ''}
      initialMatchId={params.get('match')}
    />
  );
}

export function JobsPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Find matches"
        description="Review roles analyzed by your agent against your profile."
        actions={<DemoDataTag />}
      />
      <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading matches…</p>}>
        <JobsBrowserFromUrl />
      </Suspense>
    </div>
  );
}
