'use client';

import { useMutation } from 'convex/react';
import { api, type JobMatchId } from '@/shared/api/convex';
import { withSavedFlag } from '../lib/applyMatchChange';

/** Resolves to false when the change couldn't be saved. */
export type SetJobSaved = (jobMatchId: string, saved: boolean) => Promise<boolean>;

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

  return async (jobMatchId, saved) => {
    try {
      const result = await setSaved({
        jobMatchId: jobMatchId as JobMatchId,
        saved,
      });
      return result.ok;
    } catch {
      return false;
    }
  };
}
