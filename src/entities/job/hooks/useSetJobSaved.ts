'use client';

import { useMutation } from 'convex/react';
import { api, type JobMatchId } from '@/shared/api/convex';
import { withSavedFlag } from '../lib/applyMatchChange';

export type SetJobSaved = (jobMatchId: string, saved: boolean) => void;

const LIST_ARGS = {};

function useSetSavedMutation() {
  return useMutation(api.jobMatches.mutations.setSaved).withOptimisticUpdate((store, args) => {
    const current = store.getQuery(api.jobMatches.queries.list, LIST_ARGS);
    if (current === undefined) return;
    store.setQuery(api.jobMatches.queries.list, LIST_ARGS, withSavedFlag(current, args.jobMatchId, args.saved));
  });
}

/** Saves or unsaves a match. The list updates at once; Convex corrects it if the save fails. */
export function useSetJobSaved(): SetJobSaved {
  const setSaved = useSetSavedMutation();

  return (jobMatchId, saved) => {
    void setSaved({
      jobMatchId: jobMatchId as JobMatchId,
      saved,
    });
  };
}
