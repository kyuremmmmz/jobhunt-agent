'use client';

import { ArrowDown, ArrowUp, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ModelProvider, MoveDirection, PublicModelKey } from '@/entities/model-key';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { MODEL_PROVIDERS } from '@/shared/config/modelProviders';
import { ConfirmDeleteDialog, ConfirmDialog, Panel, SkeletonBlock } from '@/shared/ui';
import { useAiProviderSection, type AiProviderSectionState } from '../hooks/useAiProviderSection';

type SectionProps = {
  section: AiProviderSectionState;
};

type ModelKeyRowProps = {
  modelKey: PublicModelKey;
  index: number;
  count: number;
  section: AiProviderSectionState;
};

function isModelProvider(value: unknown): value is ModelProvider {
  return typeof value === 'string' && Object.hasOwn(MODEL_PROVIDERS, value);
}

function ModelKeyRow({ modelKey, index, count, section }: ModelKeyRowProps) {
  const moving = useAsyncAction();
  const label = MODEL_PROVIDERS[modelKey.provider].label;
  const role = index === 0 ? 'Primary' : 'Backup';

  function move(direction: MoveDirection) {
    void moving.run(() => section.move(modelKey.id, direction));
  }

  return (
    <li className="flex flex-col gap-1 px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center gap-3">
        <p className="min-w-0 flex-1 text-sm">
          <span className="font-medium">{label}</span>
          <span className="text-muted-foreground"> · </span>
          <span className="font-mono tabular-nums">••••{modelKey.last4}</span>
          <span className="text-muted-foreground"> · {role}</span>
        </p>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            aria-label={`Move ${label} up`}
            disabled={index === 0 || moving.isPending}
            onClick={() => move('up')}
          >
            <ArrowUp aria-hidden />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            aria-label={`Move ${label} down`}
            disabled={index === count - 1 || moving.isPending}
            onClick={() => move('down')}
          >
            <ArrowDown aria-hidden />
          </Button>
          <ConfirmDeleteDialog
            actionLabel="Remove"
            pendingLabel="Removing…"
            itemName={`${label} key`}
            title={`Remove your ${label} key?`}
            description={
              count === 1
                ? 'The assistant stops answering until you add a key again.'
                : `The key ending in ${modelKey.last4} will be deleted. The other saved keys keep working.`
            }
            onConfirm={() => section.remove(modelKey.id)}
          />
        </div>
      </div>
      {moving.status === 'failed' && (
        <p role="alert" className="text-xs text-destructive">
          Couldn&apos;t change the order. Try again.
        </p>
      )}
    </li>
  );
}

function SavedKeys({ section }: SectionProps) {
  const { keys } = section;

  if (keys.status === 'loading') {
    return (
      <div className="flex flex-col gap-3 px-5 py-4 sm:px-6">
        <p role="status" className="sr-only">Loading your AI keys…</p>
        <SkeletonBlock className="h-5 w-1/2" />
      </div>
    );
  }

  if (keys.status === 'error') {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm sm:px-6">
        Couldn&apos;t load your AI keys.
        <Button type="button" variant="outline" size="sm" onClick={section.reload}>
          <RotateCcw data-icon="inline-start" aria-hidden />
          Retry
        </Button>
      </div>
    );
  }

  if (keys.data.length === 0) {
    return <p className="px-5 py-4 text-sm text-ink-secondary sm:px-6">No key yet. Add one so the assistant can answer.</p>;
  }

  return (
    <ul className="divide-y" aria-label="Saved AI keys, primary first">
      {keys.data.map((modelKey, index) => (
        <ModelKeyRow key={modelKey.id} modelKey={modelKey} index={index} count={keys.data.length} section={section} />
      ))}
    </ul>
  );
}

function AddKeyForm({ section }: SectionProps) {
  const { provider, errors } = section;
  const hint = provider ? MODEL_PROVIDERS[provider].keyHint : '';
  const providerLabel = provider ? MODEL_PROVIDERS[provider].label : 'this provider';
  const describedBy = ['ai-key-hint', errors.apiKey && 'ai-key-error'].filter(Boolean).join(' ');
  const items = section.availableProviders.map((value) => ({ value, label: MODEL_PROVIDERS[value].label }));

  return (
    <form
      noValidate
      className="flex flex-col gap-4 border-t px-5 py-5 sm:px-6"
      onSubmit={(event) => {
        event.preventDefault();
        section.requestSave();
      }}
    >
      <p className="type-overline">Add key</p>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="ai-provider" className="text-sm font-medium">
          Provider
        </label>
        <Select items={items} value={provider} onValueChange={(next) => isModelProvider(next) && section.pickProvider(next)}>
          <SelectTrigger id="ai-provider" className="h-10 w-full sm:w-64" aria-invalid={Boolean(errors.provider)}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {errors.provider && <p className="text-xs text-destructive">{errors.provider}</p>}
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="ai-key" className="text-sm font-medium">
          API key
        </label>
        <Input
          id="ai-key"
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={section.apiKey}
          onChange={(event) => section.changeApiKey(event.target.value)}
          aria-invalid={Boolean(errors.apiKey)}
          aria-describedby={describedBy}
          className="h-10 px-3"
        />
        <p id="ai-key-hint" className="text-xs text-muted-foreground">
          {hint} Only the last 4 characters are shown after saving.
        </p>
        {errors.apiKey && (
          <p id="ai-key-error" role="alert" className="text-xs text-destructive">
            {errors.apiKey}
          </p>
        )}
      </div>
      <div>
        <Button type="submit" variant="outline" size="lg">
          Save key
        </Button>
      </div>
      <ConfirmDialog
        open={section.isSaveConfirmOpen}
        onOpenChange={section.setSaveConfirmOpen}
        title="Save this key?"
        description={`We'll send one small test request to ${providerLabel} to check the key, then save it.`}
        confirmLabel="Save key"
        pendingLabel="Saving…"
        errorText={section.saveErrorText}
        onConfirm={section.confirmSave}
      />
    </form>
  );
}

/** Settings → AI provider. Lives outside the profile form: each change here saves on its own. */
export function AiProviderSection() {
  const section = useAiProviderSection();

  return (
    <Panel title="AI provider">
      <p className="px-5 pt-4 text-sm text-ink-secondary sm:px-6">
        The assistant runs on your own API key. The primary key answers first; backups take over if it fails or runs
        out of quota.
      </p>
      <SavedKeys section={section} />
      {section.canAdd && <AddKeyForm section={section} />}
    </Panel>
  );
}
