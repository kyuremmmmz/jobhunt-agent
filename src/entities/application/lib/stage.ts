import type { ApplicationStage } from '../model/types';

const STAGE_META: Record<ApplicationStage, { label: string; progress: number }> = {
  SAVED: { label: 'Saved', progress: 10 },
  PREPARING: { label: 'Preparing', progress: 25 },
  APPLIED: { label: 'Applied', progress: 40 },
  SCREENING: { label: 'Screening', progress: 55 },
  INTERVIEWING: { label: 'Interviewing', progress: 75 },
  OFFER: { label: 'Offer', progress: 100 },
  CLOSED: { label: 'Closed', progress: 100 },
};

export function stageLabel(stage: ApplicationStage) {
  return STAGE_META[stage].label;
}

export function stageProgress(stage: ApplicationStage) {
  return STAGE_META[stage].progress;
}
