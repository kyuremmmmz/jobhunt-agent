'use client';

import { AddApplicationDialog } from '@/features/add-application';
import { CardListSkeleton, PageHeader } from '@/shared/ui';
import { useApplicationsPage, type ApplicationsPageState } from '../hooks/useApplicationsPage';
import { ApplicationCard } from './ApplicationCard';
import { ApplicationDetailPanel } from './ApplicationDetailPanel';
import { ApplicationsTable } from './ApplicationsTable';
import { StageFilterSelect } from './StageFilterSelect';

const NOTICE = 'rounded-card border bg-card px-6 py-10 text-center text-sm text-ink-secondary xl:rounded-none xl:border-0';

function emptyApplicationsText(total: number): string {
  if (total === 0) return 'No applications yet. Add one to start tracking it.';
  return 'No applications with this status. Choose another status or add an application.';
}

type ApplicationsBodyProps = {
  page: ApplicationsPageState;
};

function ApplicationsBody({ page }: ApplicationsBodyProps) {
  const { visible, selected } = page;

  if (page.status === 'loading') {
    return (
      <>
        <p role="status" className="sr-only">Loading applications…</p>
        <CardListSkeleton />
      </>
    );
  }

  if (page.status === 'error') {
    return (
      <p role="alert" className={NOTICE}>
        Couldn&apos;t load your applications. Reload the page to try again.
      </p>
    );
  }

  if (visible.length === 0) return <p className={NOTICE}>{emptyApplicationsText(page.total)}</p>;

  return (
    <>
      <ApplicationsTable applications={visible} selectedId={selected?.id} timeZone={page.timeZone} onSelect={page.select} />
      <ul className="flex flex-col gap-3 xl:hidden">
        {visible.map((application) => (
          <ApplicationCard key={application.id} application={application} page={page} />
        ))}
      </ul>
    </>
  );
}

export function ApplicationsPage() {
  const page = useApplicationsPage();
  const { visible, selected } = page;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Applications"
        description="Track your pipeline and keep the next step clear."
        actions={<AddApplicationDialog onAdd={page.add} />}
      />
      {page.hasUnsavedEdits && (
        <p role="status" className="text-sm text-ink-secondary">
          Changes last for this visit only. Saving applications isn&apos;t connected yet.
        </p>
      )}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <section aria-label="Applications" className="flex flex-col gap-3 xl:gap-0 xl:overflow-hidden xl:rounded-panel xl:border xl:bg-card xl:shadow-card">
          <div className="flex items-center justify-between gap-3 xl:border-b xl:px-4 xl:py-3">
            <StageFilterSelect value={page.stageFilter} onChange={page.setStageFilter} />
            <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
              {visible.length} of {page.total} applications
            </p>
          </div>
          <ApplicationsBody page={page} />
        </section>
        {selected && <ApplicationDetailPanel application={selected} page={page} />}
      </div>
    </div>
  );
}
