'use client';

import { useMutation } from 'convex/react';
import { api, type JobMatchId } from '@/shared/api/convex';
import { withoutMatch } from '../lib/applyMatchChange';

/** Resolves to false when the match couldn't be removed. */
export type RemoveJobMatch = (jobMatchId: string) => Promise<boolean>;

const LIST_ARGS = {};

function useRemoveMutation() {
  return useMutation(api.jobMatches.mutations.remove).withOptimisticUpdate((store, args) => {
    const current = store.getQuery(api.jobMatches.queries.list, LIST_ARGS);
    if (current === undefined) return;
    store.setQuery(api.jobMatches.queries.list, LIST_ARGS, withoutMatch(current, args.jobMatchId));
  });
}

/** Removes a match. It leaves the list at once; Convex puts it back if the delete fails. */
export function useRemoveJobMatch(): RemoveJobMatch {
  const remove = useRemoveMutation();

  return async (jobMatchId) => {
    try {
      const result = await remove({ jobMatchId: jobMatchId as JobMatchId });
      return result.ok;
    } catch {
      return false;
    }
  };
}
