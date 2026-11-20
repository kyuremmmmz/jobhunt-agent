'use client';

import { ArrowRight, Sparkles } from 'lucide-react';
import { Panel } from '@/shared/ui';
import { useCompanionDraft } from '../model/useCompanionDraft';
import { CompanionComposer } from './CompanionComposer';

type AICompanionProps = {
  tip: string;
  quickActions: string[];
  className?: string;
};

export function AICompanion({ tip, quickActions, className }: AICompanionProps) {
  const { draft, setDraft, sent, submit } = useCompanionDraft();

  return (
    <Panel
      title="AI companion"
      className={className}
      icon={
        <span className="grid size-7 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Sparkles className="size-4" aria-hidden />
        </span>
      }
    >
      <div className="flex flex-1 flex-col gap-6 p-5 sm:p-6">
        <p className="max-w-[70ch] rounded-card bg-accent p-4 text-sm/[22px] text-accent-foreground">{tip}</p>
        <div>
          <h3 className="mb-3 type-overline">
            Quick actions
          </h3>
          <ul className="flex flex-col gap-2">
            {quickActions.map((action) => (
              <li key={action}>
                <button
                  type="button"
                  onClick={() => setDraft(action)}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border bg-card px-3 text-left text-sm transition-colors duration-150 hover:bg-surface-subtle"
                >
                  {action}
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </div>
        {sent.length > 0 && (
          <div className="flex flex-col items-end gap-2" aria-live="polite">
            {sent.map((text, index) => (
              <p key={index} className="max-w-[85%] rounded-panel border bg-surface-subtle px-3.5 py-2.5 text-sm">
                {text}
              </p>
            ))}
            <p className="text-xs text-muted-foreground">Replies will appear here once the assistant is connected.</p>
          </div>
        )}
      </div>
      <CompanionComposer draft={draft} onDraftChange={setDraft} onSubmit={submit} />
    </Panel>
  );
}
