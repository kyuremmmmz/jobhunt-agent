import { BarChart3 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { Confidence } from '../model/types';

const CONFIDENCE_BADGE = {
  HIGH: { label: 'High confidence', variant: 'info' },
  MEDIUM: { label: 'Medium confidence', variant: 'neutral' },
  LOW: { label: 'Low confidence', variant: 'warning' },
} as const satisfies Record<Confidence, { label: string; variant: string }>;

export function ConfidenceBadge({ confidence }: { confidence: Confidence }) {
  const { label, variant } = CONFIDENCE_BADGE[confidence];
  return (
    <Badge variant={variant}>
      <BarChart3 data-icon="inline-start" aria-hidden />
      {label}
    </Badge>
  );
}
