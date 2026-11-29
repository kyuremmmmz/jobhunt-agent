import { Button } from '@/components/ui/button';
import type { SettingsFormState } from '../hooks/useSettingsForm';

function statusText({ saveState, isDirty }: SettingsFormState) {
  if (saveState === 'invalid') return 'Fix the highlighted fields to save.';
  if (saveState === 'saving') return 'Saving…';
  if (saveState === 'failed') return "Couldn't save. Check your connection and try again.";
  if (isDirty) return 'You have unsaved changes.';
  if (saveState === 'saved') return 'Saved.';
  return '';
}

function isProblem({ saveState }: SettingsFormState) {
  return saveState === 'invalid' || saveState === 'failed';
}

export function SettingsFooter({ form }: { form: SettingsFormState }) {
  const text = statusText(form);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p role="status" className={isProblem(form) ? 'text-sm text-destructive' : 'text-sm text-ink-secondary'}>
        {text}
      </p>
      <div className="flex gap-3 sm:ml-auto">
        {form.isDirty && (
          <Button type="button" variant="outline" size="lg" onClick={form.discard}>
            Discard changes
          </Button>
        )}
        <Button type="submit" size="lg" disabled={!form.isDirty || form.saveState === 'saving'}>
          Save changes
        </Button>
      </div>
    </div>
  );
}
