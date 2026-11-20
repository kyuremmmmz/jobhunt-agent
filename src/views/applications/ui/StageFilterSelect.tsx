import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { APPLICATION_STAGES, isApplicationStage, stageLabel } from '@/entities/application';
import type { StageFilter } from '../hooks/useApplicationsPage';

type StageFilterSelectProps = {
  value: StageFilter;
  onChange: (value: StageFilter) => void;
};

const STAGE_FILTER_ITEMS = [
  { value: 'ALL', label: 'All statuses' },
  ...APPLICATION_STAGES.map((stage) => ({ value: stage, label: stageLabel(stage) })),
];

export function StageFilterSelect({ value, onChange }: StageFilterSelectProps) {
  return (
    <Select items={STAGE_FILTER_ITEMS} value={value} onValueChange={(next) => next !== null && (next === 'ALL' || isApplicationStage(next)) && onChange(next)}>
      <SelectTrigger aria-label="Filter by status" className="h-10 min-w-40 bg-card">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="ALL">All statuses</SelectItem>
        {APPLICATION_STAGES.map((stage) => (
          <SelectItem key={stage} value={stage}>
            {stageLabel(stage)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
