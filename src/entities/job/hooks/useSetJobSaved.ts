'use client';

import { useMutation } from 'convex/react';
import { api, type JobMatchId } from '@/shared/api/convex';
import { withSavedFlag } from '../lib/withSavedFlag';

export type SetJobSaved = (jobMatchId: string, saved: boolean) => void;

const LIST_ARGS = {};

/** Saves or unsaves a match. The list updates at once; Convex corrects it if the save fails. */
export function useSetJobSaved(): SetJobSaved {
  const setSaved = useMutation(api.jobMatches.mutations.setSaved).withOptimisticUpdate((store, { jobMatchId, saved }) => {
    const current = store.getQuery(api.jobMatches.queries.list, LIST_ARGS);
    if (current === undefined) return;
    store.setQuery(api.jobMatches.queries.list, LIST_ARGS, withSavedFlag(current, jobMatchId, saved));
  });

  return (jobMatchId, saved) => {
    void setSaved({ jobMatchId: jobMatchId as JobMatchId, saved });
  };
}
