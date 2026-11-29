import { FormField, Panel } from '@/shared/ui';
import type { SettingsFormState } from '../hooks/useSettingsForm';
import { ResumeRow } from './ResumeRow';

export function ProfileSection({ form }: { form: SettingsFormState }) {
  const { values, errors, setField } = form;

  return (
    <Panel title="Profile">
      <div className="flex flex-col gap-5 p-5 sm:p-6">
        <FormField
          id="settings-name"
          label="Name"
          autoComplete="name"
          value={values.fullName}
          error={errors.fullName}
          onChange={(value) => setField('fullName', value)}
        />
        <FormField
          id="settings-headline"
          label="Headline"
          hint="One line the assistant uses when drafting cover letters."
          value={values.headline}
          onChange={(value) => setField('headline', value)}
        />
        <FormField
          id="settings-location"
          label="Where you live"
          autoComplete="address-level2"
          value={values.location}
          onChange={(value) => setField('location', value)}
        />
        <ResumeRow
          resume={values.resume}
          status={form.resumeState}
          onReplace={form.replaceResume}
          onRemove={form.removeResume}
        />
      </div>
    </Panel>
  );
}
