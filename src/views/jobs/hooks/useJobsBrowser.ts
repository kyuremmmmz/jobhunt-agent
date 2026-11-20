import { useState } from 'react';
import { DEMO_JOBS, DEMO_SAVED_JOB_IDS } from '../config/demoJobs';
import { filterJobs, type JobsFilters, type JobsSort, type JobsTab } from '../lib/filterJobs';

type UseJobsBrowserOptions = {
  initialQuery: string;
  initialMatchId: string | null;
};

// Backend handoff point: DEMO_JOBS and the saved set become Convex queries/mutations.
export function useJobsBrowser({ initialQuery, initialMatchId }: UseJobsBrowserOptions) {
  const jobs = DEMO_JOBS;
  const [query, setQuery] = useState(initialQuery);
  const [location, setLocation] = useState('');
  const [filters, setFilters] = useState<JobsFilters>({ eligibleOnly: false, remoteOnly: false });
  const [tab, setTab] = useState<JobsTab>('all');
  const [sort, setSort] = useState<JobsSort>('match');
  const [savedIds, setSavedIds] = useState<ReadonlySet<string>>(() => new Set(DEMO_SAVED_JOB_IDS));
  const [selectedId, setSelectedId] = useState(initialMatchId);
  const [expandedId, setExpandedId] = useState(initialMatchId);

  const visible = filterJobs(jobs, { query, location, filters, tab, sort, savedIds });
  const selected = visible.find((job) => job.id === selectedId) ?? visible[0];

  function toggleSaved(id: string) {
    setSavedIds((previous) => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  // Mobile shows details inline under a card; desktop shows the side panel.
  function toggleExpanded(id: string) {
    setSelectedId(id);
    setExpandedId((previous) => (previous === id ? null : id));
  }

  return {
    isDemo: true,
    visible,
    selected,
    expandedId,
    counts: { all: jobs.length, saved: savedIds.size },
    search: { query, setQuery, location, setLocation, filters, setFilters },
    view: { tab, setTab, sort, setSort },
    isSaved: (id: string) => savedIds.has(id),
    toggleSaved,
    select: setSelectedId,
    toggleExpanded,
  };
}

export type JobsBrowserState = ReturnType<typeof useJobsBrowser>;
