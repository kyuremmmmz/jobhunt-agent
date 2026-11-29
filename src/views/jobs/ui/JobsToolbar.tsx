import { cn } from '@/lib/utils';
import { DemoDataTag } from '@/shared/ui';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { JobsSort, JobsTab } from '../lib/filterJobs';
import type { JobsBrowserState } from '../hooks/useJobsBrowser';

type JobsToolbarProps = {
  view: JobsBrowserState['view'];
  counts: JobsBrowserState['counts'];
  resultCount: number;
  isDemo: boolean;
};

function isSort(value: string): value is JobsSort {
  return value === 'match' || value === 'company';
}

const TABS: { id: JobsTab; label: string }[] = [
  { id: 'postings', label: 'New postings' },
  { id: 'all', label: 'All matches' },
  { id: 'saved', label: 'Saved' },
];

const SORT_ITEMS = [
  { value: 'match', label: 'Highest match' },
  { value: 'company', label: 'Company A–Z' },
];

type JobsTabsProps = {
  view: JobsBrowserState['view'];
  counts: JobsBrowserState['counts'];
};

type SortSelectProps = {
  view: JobsBrowserState['view'];
};

function JobsTabs({ view, counts }: JobsTabsProps) {
  return (
    <div role="tablist" aria-label="Job lists" className="flex gap-6">
      {TABS.map((tab) => {
        const isActive = view.tab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => view.setTab(tab.id)}
            className={cn(
              '-mb-px flex h-11 items-center gap-2 border-b-2 text-sm font-medium transition-colors duration-150',
              isActive ? 'border-primary text-foreground' : 'border-transparent text-ink-secondary hover:text-foreground',
            )}
          >
            {tab.label}
            <span className="text-xs text-muted-foreground tabular-nums">{counts[tab.id]}</span>
          </button>
        );
      })}
    </div>
  );
}

function SortSelect({ view }: SortSelectProps) {
  return (
    <Select items={SORT_ITEMS} value={view.sort} onValueChange={(value) => value !== null && isSort(value) && view.setSort(value)}>
      <SelectTrigger aria-label="Sort by" className="h-9 border-0 shadow-none">
        <span className="text-muted-foreground">Sort:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        <SelectItem value="match">Highest match</SelectItem>
        <SelectItem value="company">Company A–Z</SelectItem>
      </SelectContent>
    </Select>
  );
}

export function JobsToolbar({ view, counts, resultCount, isDemo }: JobsToolbarProps) {
  // Postings are always newest first, so sorting only applies to matches.
  const showSort = view.tab !== 'postings';

  return (
    <div className="flex flex-col-reverse gap-2 border-b sm:flex-row sm:items-end sm:justify-between sm:gap-6">
      <div className="flex items-center gap-4">
        <JobsTabs view={view} counts={counts} />
        {isDemo && <DemoDataTag />}
      </div>
      <div className="flex items-center justify-between gap-3 sm:pb-2">
        <p className="text-xs text-muted-foreground tabular-nums" aria-live="polite">
          {resultCount} shown
        </p>
        {showSort && <SortSelect view={view} />}
      </div>
    </div>
  );
}
