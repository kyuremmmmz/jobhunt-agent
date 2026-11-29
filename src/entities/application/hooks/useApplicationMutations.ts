'use client';

import { useMutation } from 'convex/react';
import { api, type ApplicationId } from '@/shared/api/convex';
import type { ApplicationStage } from '../model/types';

export type NewApplicationInput = {
  role: string;
  company: string;
  stage: ApplicationStage;
};

type SaveResult = {
  ok: boolean;
};

export type ApplicationMutations = {
  /** Resolves to the new application's id, or null if it couldn't be saved. */
  create: (input: NewApplicationInput) => Promise<string | null>;
  /** Each resolves to false when the change couldn't be saved. */
  setStage: (applicationId: string, stage: ApplicationStage) => Promise<boolean>;
  setChecklistItemDone: (applicationId: string, itemId: string, done: boolean) => Promise<boolean>;
};

// A thrown network error and an error Result both count as "not saved".
async function savedOk(run: () => Promise<SaveResult>): Promise<boolean> {
  try {
    return (await run()).ok;
  } catch {
    return false;
  }
}

export function useApplicationMutations(): ApplicationMutations {
  const createMutation = useMutation(api.applications.mutations.create);
  const setStageMutation = useMutation(api.applications.mutations.setStage);
  const setChecklistMutation = useMutation(api.applications.mutations.setChecklistItemDone);

  return {
    create: async (input) => {
      try {
        const result = await createMutation(input);
        return result.ok ? result.data : null;
      } catch {
        return null;
      }
    },
    setStage: (applicationId, stage) =>
      savedOk(() => setStageMutation({ applicationId: applicationId as ApplicationId, stage })),
    setChecklistItemDone: (applicationId, itemId, done) =>
      savedOk(() => setChecklistMutation({ applicationId: applicationId as ApplicationId, itemId, done })),
  };
}
