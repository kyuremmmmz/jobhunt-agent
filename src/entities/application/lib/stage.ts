import type { ApplicationStage } from '../model/types';

export type StageTone = 'neutral' | 'info' | 'success' | 'warning';

const STAGE_META: Record<ApplicationStage, { label: string; progress: number; tone: StageTone }> = {
  SAVED: { label: 'Saved', progress: 10, tone: 'neutral' },
  PREPARING: { label: 'Preparing', progress: 25, tone: 'warning' },
  APPLIED: { label: 'Applied', progress: 40, tone: 'info' },
  SCREENING: { label: 'Screening', progress: 55, tone: 'info' },
  INTERVIEWING: { label: 'Interviewing', progress: 75, tone: 'success' },
  OFFER: { label: 'Offer', progress: 100, tone: 'success' },
  CLOSED: { label: 'Closed', progress: 100, tone: 'neutral' },
};

/** Pipeline order, for pickers and filters. */
export const APPLICATION_STAGES: readonly ApplicationStage[] = [
  'SAVED',
  'PREPARING',
  'APPLIED',
  'SCREENING',
  'INTERVIEWING',
  'OFFER',
  'CLOSED',
];

export function isApplicationStage(value: string): value is ApplicationStage {
  return Object.hasOwn(STAGE_META, value);
}

export function stageLabel(stage: ApplicationStage) {
  return STAGE_META[stage].label;
}

export function stageProgress(stage: ApplicationStage) {
  return STAGE_META[stage].progress;
}

export function stageTone(stage: ApplicationStage) {
  return STAGE_META[stage].tone;
}
