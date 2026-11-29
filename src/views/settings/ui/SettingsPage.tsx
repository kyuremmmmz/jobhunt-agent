'use client';

import { CardListSkeleton, PageHeader } from '@/shared/ui';
import { useSettingsForm, type SettingsFormState } from '../hooks/useSettingsForm';
import { AiProviderSection } from './AiProviderSection';
import { NotificationsSection } from './NotificationsSection';
import { PreferencesSection } from './PreferencesSection';
import { ProfileSection } from './ProfileSection';
import { SettingsFooter } from './SettingsFooter';

type SettingsBodyProps = {
  form: SettingsFormState;
};

function SettingsBody({ form }: SettingsBodyProps) {
  if (form.status === 'loading') {
    return (
      <>
        <p role="status" className="sr-only">Loading settings…</p>
        <CardListSkeleton />
      </>
    );
  }

  if (form.status === 'error') {
    return (
      <p role="alert" className="rounded-panel border bg-card p-6 text-sm shadow-card">
        Couldn&apos;t load your settings. Reload the page to try again.
      </p>
    );
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        form.requestSave();
      }}
    >
      <ProfileSection form={form} />
      <PreferencesSection form={form} />
      <NotificationsSection form={form} />
      <SettingsFooter form={form} />
    </form>
  );
}

export function SettingsPage() {
  const form = useSettingsForm();

  return (
    <div className="flex max-w-[768px] flex-col gap-6">
      <PageHeader
        title="Settings"
        description="Your profile, resume, AI key, and what counts as a good match."
      />
      <SettingsBody form={form} />
      {/* Outside the profile form: keys save one change at a time and have their own Add key form. */}
      <AiProviderSection />
    </div>
  );
}
