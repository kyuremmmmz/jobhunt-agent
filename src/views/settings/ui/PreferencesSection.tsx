import { FormField, Panel } from '@/shared/ui';
import type { SettingsFormState } from '../hooks/useSettingsForm';
import { ArrangementField } from './ArrangementField';

export function PreferencesSection({ form }: { form: SettingsFormState }) {
  const { values, errors, setField } = form;

  return (
    <Panel title="Job preferences">
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        <p className="text-sm text-ink-secondary">Match scores compare each role against these preferences and your resume.</p>
        <FormField
          id="settings-roles"
          label="Target roles"
          hint="Separate roles with commas."
          value={values.targetRoles}
          onChange={(value) => setField('targetRoles', value)}
        />
        <FormField
          id="settings-locations"
          label="Preferred locations"
          value={values.preferredLocations}
          onChange={(value) => setField('preferredLocations', value)}
        />
        <ArrangementField selected={values.arrangements} error={errors.arrangements} onToggle={form.toggleArrangement} />
        <FormField
          id="settings-salary"
          label="Minimum yearly salary (USD)"
          inputMode="numeric"
          hint="Optional. Left blank, salary shows as Not enough information in match scores."
          value={values.minSalary}
          error={errors.minSalary}
          onChange={(value) => setField('minSalary', value)}
        />
      </div>
    </Panel>
  );
}
