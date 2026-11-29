'use client';

import { useMutation } from 'convex/react';
import { api, type JobMatchId } from '@/shared/api/convex';

/** Resolves to false when the match couldn't be removed. */
export type RemoveJobMatch = (jobMatchId: string) => Promise<boolean>;

/** Removes a match. Not optimistic: the confirm dialog shows "Removing…" until Convex is done. */
export function useRemoveJobMatch(): RemoveJobMatch {
  const remove = useMutation(api.jobMatches.mutations.remove);

  return async (jobMatchId) => {
    try {
      const result = await remove({ jobMatchId: jobMatchId as JobMatchId });
      return result.ok;
    } catch {
      return false;
    }
  };
}
