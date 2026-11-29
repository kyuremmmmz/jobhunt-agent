import type { ApplicationStage, ChecklistItem } from '../model/types';

type ChangeableApplication = {
  id: string;
  stage: ApplicationStage;
  checklist: ChecklistItem[];
};

// Same shape as a Convex Result; generic so it fits both the app types and Convex's exact ones.
type ApplicationList<T, E> =
  | { ok: true; data: T[] }
  | { ok: false; error: E };

type ApplicationChange<T> = (application: T) => T;

function changeOne<T extends ChangeableApplication, E>(
  list: ApplicationList<T, E>,
  applicationId: string,
  change: ApplicationChange<T>,
): ApplicationList<T, E> {
  if (!list.ok) return list;
  return {
    ok: true,
    data: list.data.map((application) => (application.id === applicationId ? change(application) : application)),
  };
}

/** Optimistic update for a stage change. The server adds the timeline event. */
export function withStage<T extends ChangeableApplication, E>(
  list: ApplicationList<T, E>,
  applicationId: string,
  stage: ApplicationStage,
): ApplicationList<T, E> {
  return changeOne(list, applicationId, (application) => ({
    ...application,
    stage,
  }));
}

/** Optimistic update for ticking or unticking one checklist item. */
export function withChecklistItemDone<T extends ChangeableApplication, E>(
  list: ApplicationList<T, E>,
  applicationId: string,
  itemId: string,
  done: boolean,
): ApplicationList<T, E> {
  return changeOne(list, applicationId, (application) => ({
    ...application,
    checklist: application.checklist.map((item) => (item.id === itemId ? { ...item, done } : item)),
  }));
}

/** Optimistic update for deleting an application. */
export function withoutApplication<T extends ChangeableApplication, E>(
  list: ApplicationList<T, E>,
  applicationId: string,
): ApplicationList<T, E> {
  if (!list.ok) return list;
  return {
    ok: true,
    data: list.data.filter((application) => application.id !== applicationId),
  };
}
