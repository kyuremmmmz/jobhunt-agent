'use client';

import { useMutation } from 'convex/react';
import { api, type ApplicationId } from '@/shared/api/convex';
import { withChecklistItemDone, withStage, withoutApplication } from '../lib/applyApplicationChange';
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
  remove: (applicationId: string) => Promise<boolean>;
};

const LIST_ARGS = {};

// A thrown network error and an error Result both count as "not saved".
async function savedOk(run: () => Promise<SaveResult>): Promise<boolean> {
  try {
    return (await run()).ok;
  } catch {
    return false;
  }
}

function useSetStageMutation() {
  return useMutation(api.applications.mutations.setStage).withOptimisticUpdate((store, args) => {
    const current = store.getQuery(api.applications.queries.list, LIST_ARGS);
    if (current === undefined) return;
    store.setQuery(api.applications.queries.list, LIST_ARGS, withStage(current, args.applicationId, args.stage));
  });
}

function useSetChecklistMutation() {
  return useMutation(api.applications.mutations.setChecklistItemDone).withOptimisticUpdate((store, args) => {
    const current = store.getQuery(api.applications.queries.list, LIST_ARGS);
    if (current === undefined) return;
    const next = withChecklistItemDone(current, args.applicationId, args.itemId, args.done);
    store.setQuery(api.applications.queries.list, LIST_ARGS, next);
  });
}

function useRemoveMutation() {
  return useMutation(api.applications.mutations.remove).withOptimisticUpdate((store, args) => {
    const current = store.getQuery(api.applications.queries.list, LIST_ARGS);
    if (current === undefined) return;
    store.setQuery(api.applications.queries.list, LIST_ARGS, withoutApplication(current, args.applicationId));
  });
}

/** Changes show at once (optimistic); Convex corrects the list if a save fails. */
export function useApplicationMutations(): ApplicationMutations {
  const createMutation = useMutation(api.applications.mutations.create);
  const setStageMutation = useSetStageMutation();
  const setChecklistMutation = useSetChecklistMutation();
  const removeMutation = useRemoveMutation();

  async function create(input: NewApplicationInput): Promise<string | null> {
    try {
      const result = await createMutation(input);
      return result.ok ? result.data : null;
    } catch {
      return null;
    }
  }

  function setStage(applicationId: string, stage: ApplicationStage): Promise<boolean> {
    return savedOk(() =>
      setStageMutation({
        applicationId: applicationId as ApplicationId,
        stage,
      }),
    );
  }

  function setChecklistItemDone(applicationId: string, itemId: string, done: boolean): Promise<boolean> {
    return savedOk(() =>
      setChecklistMutation({
        applicationId: applicationId as ApplicationId,
        itemId,
        done,
      }),
    );
  }

  function remove(applicationId: string): Promise<boolean> {
    return savedOk(() => removeMutation({ applicationId: applicationId as ApplicationId }));
  }

  return { create, setStage, setChecklistItemDone, remove };
}
