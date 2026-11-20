import { ProgressBar } from '@/shared/ui';
import type { MatchCriteria } from '../model/types';

const CRITERIA_LABELS: Record<keyof MatchCriteria, string> = {
  skills: 'Skills',
  experience: 'Experience',
  salary: 'Salary',
  workArrangement: 'Work arrangement',
  careerAlignment: 'Career alignment',
};

export function MatchCriteriaList({ criteria }: { criteria: MatchCriteria }) {
  const entries = Object.entries(CRITERIA_LABELS) as [keyof MatchCriteria, string][];
  return (
    <ul className="flex flex-col gap-4">
      {entries.map(([key, label]) => {
        const score = criteria[key];
        return (
          <li key={key} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">{label}</span>
              {score === null ? (
                <span className="text-xs text-muted-foreground">Not enough information</span>
              ) : (
                <span className="font-medium text-primary tabular-nums">{score}%</span>
              )}
            </div>
            {score !== null && <ProgressBar value={score} label={`${label} match`} />}
          </li>
        );
      })}
    </ul>
  );
}
