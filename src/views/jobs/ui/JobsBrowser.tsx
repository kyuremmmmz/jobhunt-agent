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

function MatchesView({ jobs }: MatchesViewProps) {
  return (
    <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_480px]">
      {jobs.visible.length === 0 ? (
        <p className="rounded-card border bg-card px-6 py-10 text-center text-sm text-ink-secondary shadow-card">
          No roles match these filters. Clear a filter or try a broader search.
        </p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Job matches">
          {jobs.visible.map((job) => (
            <JobMatchCard
              key={job.id}
              job={job}
              isSelected={job.id === jobs.selected?.id}
              isExpanded={job.id === jobs.expandedId}
              isSaved={jobs.isSaved(job.id)}
              onSelect={() => jobs.select(job.id)}
              onToggleExpanded={() => jobs.toggleExpanded(job.id)}
              onToggleSaved={() => jobs.toggleSaved(job.id)}
            />
          ))}
        </ul>
      )}
      {jobs.selected && (
        <MatchDetailPanel
          job={jobs.selected}
          isSaved={jobs.isSaved(jobs.selected.id)}
          onToggleSaved={() => jobs.toggleSaved(jobs.selected.id)}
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
      <JobsToolbar view={jobs.view} counts={jobs.counts} resultCount={resultCount} isDemo={jobs.isDemo} />
      {isPostings ? <JobPostingsList postings={jobs.postings} /> : <MatchesView jobs={jobs} />}
    </>
  );
}
