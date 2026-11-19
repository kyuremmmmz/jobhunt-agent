import { Badge } from '@/components/ui/badge';
import type { Eligibility } from '../model/types';

const ELIGIBILITY_BADGE = {
  ELIGIBLE: { label: 'Eligible', variant: 'success' },
  POTENTIALLY_ELIGIBLE: { label: 'Potentially eligible', variant: 'warning' },
  NOT_ELIGIBLE: { label: 'Not eligible', variant: 'danger' },
} as const satisfies Record<Eligibility, { label: string; variant: string }>;

export function EligibilityBadge({ eligibility }: { eligibility: Eligibility }) {
  const { label, variant } = ELIGIBILITY_BADGE[eligibility];
  return <Badge variant={variant}>{label}</Badge>;
}
