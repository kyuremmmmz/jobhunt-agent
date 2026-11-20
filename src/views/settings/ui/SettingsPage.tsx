'use client';

import { DemoDataTag, PageHeader } from '@/shared/ui';
import { useSettingsForm } from '../hooks/useSettingsForm';
import { NotificationsSection } from './NotificationsSection';
import { PreferencesSection } from './PreferencesSection';
import { ProfileSection } from './ProfileSection';
import { SettingsFooter } from './SettingsFooter';

export function SettingsPage() {
  const form = useSettingsForm();

  return (
    <div className="flex max-w-[768px] flex-col gap-6">
      <PageHeader
        title="Settings"
        description="Your profile, resume, and what counts as a good match."
        actions={<DemoDataTag />}
      />
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          form.save();
        }}
      >
        <ProfileSection form={form} />
        <PreferencesSection form={form} />
        <NotificationsSection form={form} />
        <SettingsFooter form={form} />
      </form>
    </div>
  );
}
