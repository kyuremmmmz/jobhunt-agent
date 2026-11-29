import { CardListSkeleton } from '@/shared/ui';
import { useJobsBrowser, type JobsBrowserState } from '../hooks/useJobsBrowser';
import { JobMatchCard } from './JobMatchCard';
import { JobPostingsList } from './JobPostingsList';
import { JobsSearchBar } from './JobsSearchBar';
import { JobsToolbar } from './JobsToolbar';
import { MatchDetailPanel } from './MatchDetailPanel';

type JobsBrowserProps = {
  initialQuery: string;
  initialMatchId: string | null;
};

type MatchesViewProps = {
  jobs: JobsBrowserState;
};

const NOTICE = 'rounded-card border bg-card px-6 py-10 text-center text-sm text-ink-secondary shadow-card';

function emptyMatchesText(jobs: JobsBrowserState): string {
  if (jobs.matchesTotal === 0) return 'No matches yet. Paste a job into the assistant to get it scored.';
  if (jobs.view.tab === 'saved') return 'No saved matches match these filters.';
  return 'No roles match these filters. Clear a filter or try a broader search.';
}

function MatchesView({ jobs }: MatchesViewProps) {
  if (jobs.matchesStatus === 'loading') {
    return (
      <>
        <p role="status" className="sr-only">Loading matches…</p>
        <CardListSkeleton />
      </>
    );
  }

  if (jobs.matchesStatus === 'error') {
    return <p role="alert" className={NOTICE}>Couldn&apos;t load your matches. Reload the page to try again.</p>;
  }

  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_480px]">
      {jobs.saveFailed && (
        <p role="alert" className="text-sm text-destructive xl:col-span-2">
          Couldn&apos;t save that match. Check your connection and try again.
        </p>
      )}
      {jobs.visible.length === 0 ? (
        <p className={NOTICE}>{emptyMatchesText(jobs)}</p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Job matches">
          {jobs.visible.map((job) => (
            <JobMatchCard
              key={job.id}
              job={job}
              isSelected={job.id === jobs.selected?.id}
              isExpanded={job.id === jobs.expandedId}
              isSaved={jobs.isSaved(job.id)}
              isSaving={jobs.isSaving(job.id)}
              onSelect={() => jobs.select(job.id)}
              onToggleExpanded={() => jobs.toggleExpanded(job.id)}
              onToggleSaved={() => jobs.toggleSaved(job.id)}
              onRemove={() => jobs.removeMatch(job.id)}
            />
          ))}
        </ul>
      )}
      {jobs.selected && (
        <MatchDetailPanel
          job={jobs.selected}
          isSaved={jobs.isSaved(jobs.selected.id)}
          isSaving={jobs.isSaving(jobs.selected.id)}
          onToggleSaved={() => jobs.toggleSaved(jobs.selected.id)}
          onRemove={() => jobs.removeMatch(jobs.selected.id)}
        />
      )}
    </div>
  );
}

export function JobsBrowser(props: JobsBrowserProps) {
  const jobs = useJobsBrowser(props);
  const isPostings = jobs.view.tab === 'postings';
  const resultCount = isPostings ? jobs.postings.visible.length : jobs.visible.length;

  return (
    <>
      <JobsSearchBar search={jobs.search} showEligibleFilter={!isPostings} />
      <JobsToolbar view={jobs.view} counts={jobs.counts} resultCount={resultCount} />
      {isPostings ? <JobPostingsList postings={jobs.postings} /> : <MatchesView jobs={jobs} />}
    </>
  );
}
