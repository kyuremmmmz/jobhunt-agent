import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/shared/ui';
import type { SettingsFormState } from '../hooks/useSettingsForm';

type SettingsFooterProps = {
  form: SettingsFormState;
};

function statusText({ saveState, isDirty }: SettingsFormState) {
  if (saveState === 'invalid') return 'Fix the highlighted fields to save.';
  if (isDirty) return 'You have unsaved changes.';
  if (saveState === 'saved') return 'Saved.';
  return '';
}

function DiscardButton({ form }: SettingsFooterProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <ConfirmDialog
      open={isOpen}
      onOpenChange={setIsOpen}
      title="Discard your changes?"
      description="Your unsaved edits will be lost and the form goes back to what's saved."
      confirmLabel="Discard changes"
      pendingLabel="Discarding…"
      errorText="Couldn't discard. Try again."
      onConfirm={form.discard}
      tone="destructive"
      trigger={{
        button: <Button type="button" variant="outline" size="lg" />,
        content: 'Discard changes',
      }}
    />
  );
}

export function SettingsFooter({ form }: SettingsFooterProps) {
  const text = statusText(form);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p role="status" className={form.saveState === 'invalid' ? 'text-sm text-destructive' : 'text-sm text-ink-secondary'}>
        {text}
      </p>
      <div className="flex gap-3 sm:ml-auto">
        {form.isDirty && <DiscardButton form={form} />}
        <Button type="submit" size="lg" disabled={!form.isDirty}>
          Save changes
        </Button>
      </div>
      <ConfirmDialog
        open={form.isSaveConfirmOpen}
        onOpenChange={form.setSaveConfirmOpen}
        title="Save your profile?"
        description="Your settings will be used for matching from now on."
        confirmLabel="Save changes"
        pendingLabel="Saving…"
        errorText="Couldn't save. Check your connection and try again."
        onConfirm={form.confirmSave}
      />
    </div>
  );
}
