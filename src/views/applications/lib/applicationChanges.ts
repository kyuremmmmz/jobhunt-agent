import { stageLabel, type ApplicationDetail, type ApplicationStage } from '@/entities/application';
import type { NewApplication } from '@/features/add-application';

const NOT_YET_APPLIED: ReadonlySet<ApplicationStage> = new Set(['SAVED', 'PREPARING']);

function event(label: string, at: string) {
  return { id: crypto.randomUUID(), label, at };
}

export function createApplication({ role, company, stage }: NewApplication, now: string): ApplicationDetail {
  return {
    id: crypto.randomUUID(),
    role,
    company,
    stage,
    appliedAt: NOT_YET_APPLIED.has(stage) ? null : now,
    nextAction: null,
    interview: null,
    checklist: [],
    timeline: [event('Added to tracker', now)],
  };
}

/** Moves an application to a new stage, stamping the applied date the first time it is passed. */
export function changeStage(application: ApplicationDetail, stage: ApplicationStage, now: string): ApplicationDetail {
  if (application.stage === stage) return application;
  const appliedAt = application.appliedAt ?? (NOT_YET_APPLIED.has(stage) ? null : now);
  return {
    ...application,
    stage,
    appliedAt,
    timeline: [event(`Status changed to ${stageLabel(stage).toLowerCase()}`, now), ...application.timeline],
  };
}
