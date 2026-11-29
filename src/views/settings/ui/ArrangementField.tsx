import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { WORK_ARRANGEMENTS } from '../config/settingsOptions';
import type { WorkArrangement } from '@/entities/settings';

type ArrangementFieldProps = {
  selected: WorkArrangement[];
  error?: string;
  onToggle: (arrangement: WorkArrangement, checked: boolean) => void;
};

export function ArrangementField({ selected, error, onToggle }: ArrangementFieldProps) {
  return (
    <fieldset className="flex flex-col gap-1.5" aria-describedby={error ? 'settings-arrangement-error' : undefined}>
      <legend className="mb-1.5 text-sm font-medium">Work arrangement</legend>
      <div className="flex flex-wrap gap-x-6">
        {WORK_ARRANGEMENTS.map(({ value, label }) => {
          const id = `settings-arrangement-${value.toLowerCase()}`;
          return (
            <div key={value} className="flex h-11 items-center gap-2.5">
              <Checkbox
                id={id}
                checked={selected.includes(value)}
                onCheckedChange={(checked) => onToggle(value, checked === true)}
              />
              <Label htmlFor={id} className="font-normal">
                {label}
              </Label>
            </div>
          );
        })}
      </div>
      {error && (
        <p id="settings-arrangement-error" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
