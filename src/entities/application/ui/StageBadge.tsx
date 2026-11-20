import { Badge } from '@/components/ui/badge';
import { stageLabel, stageTone } from '../lib/stage';
import type { ApplicationStage } from '../model/types';

export function StageBadge({ stage }: { stage: ApplicationStage }) {
  return <Badge variant={stageTone(stage)}>{stageLabel(stage)}</Badge>;
}
