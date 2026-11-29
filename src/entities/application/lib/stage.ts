import { STAGE_LABELS } from '@/shared/config/applicationStages';
import type { ApplicationStage } from '../model/types';

export type StageTone = 'neutral' | 'info' | 'success' | 'warning';

type StageMeta = {
  progress: number;
  tone: StageTone;
};

const STAGE_META: Record<ApplicationStage, StageMeta> = {
  SAVED: {
    progress: 10,
    tone: 'neutral',
  },
  PREPARING: {
    progress: 25,
    tone: 'warning',
  },
  APPLIED: {
    progress: 40,
    tone: 'info',
  },
  SCREENING: {
    progress: 55,
    tone: 'info',
  },
  INTERVIEWING: {
    progress: 75,
    tone: 'success',
  },
  OFFER: {
    progress: 100,
    tone: 'success',
  },
  CLOSED: {
    progress: 100,
    tone: 'neutral',
  },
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
  return STAGE_LABELS[stage];
}

export function stageProgress(stage: ApplicationStage) {
  return STAGE_META[stage].progress;
}

export function stageTone(stage: ApplicationStage) {
  return STAGE_META[stage].tone;
}
