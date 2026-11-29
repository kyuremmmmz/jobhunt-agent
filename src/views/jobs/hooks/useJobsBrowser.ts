import { useState } from 'react';
import { useJobMatches, useJobPostings, useRemoveJobMatch, useSetJobSaved, type JobMatch } from '@/entities/job';
import { filterJobs, type JobsFilters, type JobsSort, type JobsTab } from '../lib/filterJobs';
import { filterPostings, type PostingsCriteria } from '../lib/filterPostings';
import { formatLoadedCount } from '../lib/formatLoadedCount';
import { initialTab } from '../lib/initialTab';

type UseJobsBrowserOptions = {
  initialQuery: string;
  initialMatchId: string | null;
};

type JobsCounts = Record<JobsTab, string>;

const NO_MATCHES: JobMatch[] = [];

function toSavedIds(matches: JobMatch[]): ReadonlySet<string> {
  const saved = matches.filter((match) => match.saved);
  return new Set(saved.map((match) => match.id));
}

export function useJobsBrowser({ initialQuery, initialMatchId }: UseJobsBrowserOptions) {
  const matches = useJobMatches();
  const jobs = matches.status === 'ready' ? matches.data : NO_MATCHES;
  const feed = useJobPostings();
  const setJobSaved = useSetJobSaved();
  const removeJobMatch = useRemoveJobMatch();
  const [savingIds, setSavingIds] = useState<ReadonlySet<string>>(() => new Set());
  const [saveFailed, setSaveFailed] = useState(false);

  const [query, setQuery] = useState(initialQuery);
  const [location, setLocation] = useState('');
  const [filters, setFilters] = useState<JobsFilters>({ eligibleOnly: false, remoteOnly: false });
  const [tab, setTab] = useState<JobsTab>(() => initialTab(initialMatchId));
  const [sort, setSort] = useState<JobsSort>('match');
  const [selectedId, setSelectedId] = useState(initialMatchId);
  const [expandedId, setExpandedId] = useState(initialMatchId);

  const savedIds = toSavedIds(jobs);
  const visible = filterJobs(jobs, { query, location, filters, tab, sort, savedIds });
  const selected = visible.find((job) => job.id === selectedId) ?? visible[0];

  const postingsCriteria: PostingsCriteria = {
    query,
    location,
    remoteOnly: filters.remoteOnly,
  };

  const postings = {
    visible: filterPostings(feed.postings, postingsCriteria),
    loadedCount: feed.postings.length,
    status: feed.status,
    loadMore: feed.loadMore,
  };

  const counts: JobsCounts = {
    postings: formatLoadedCount(feed.postings.length, feed.status === 'Exhausted'),
    all: String(jobs.length),
    saved: String(savedIds.size),
  };

  function removeMatch(id: string): Promise<boolean> {
    return removeJobMatch(id);
  }

  function markSaving(id: string, isSaving: boolean) {
    setSavingIds((previous) => {
      const next = new Set(previous);
      if (isSaving) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function toggleSaved(id: string) {
    if (savingIds.has(id)) return;
    markSaving(id, true);
    const isSaved = await setJobSaved(id, !savedIds.has(id));
    markSaving(id, false);
    setSaveFailed(!isSaved);
  }

  // Mobile shows details inline under a card; desktop shows the side panel.
  function toggleExpanded(id: string) {
    setSelectedId(id);
    setExpandedId((previous) => (previous === id ? null : id));
  }

  return {
    matchesStatus: matches.status,
    matchesTotal: jobs.length,
    visible,
    selected,
    expandedId,
    postings,
    counts,
    search: { query, setQuery, location, setLocation, filters, setFilters },
    view: { tab, setTab, sort, setSort },
    isSaved: (id: string) => savedIds.has(id),
    toggleSaved,
    isSaving: (id: string) => savingIds.has(id),
    saveFailed,
    removeMatch,
    select: setSelectedId,
    toggleExpanded,
  };
}

export type JobsBrowserState = ReturnType<typeof useJobsBrowser>;
