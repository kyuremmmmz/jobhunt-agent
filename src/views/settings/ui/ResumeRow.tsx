'use client';

import { useRef } from 'react';
import { FileText, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DISPLAY_TIME_ZONE } from '@/shared/config/time';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { formatDate } from '@/shared/lib/date';
import { ConfirmDeleteDialog, ConfirmDialog, PendingLabel } from '@/shared/ui';
import { RESUME_ACCEPT } from '../config/settingsOptions';
import type { SettingsFormState } from '../hooks/useSettingsForm';
import { brainStatusLine, type BrainStatusTone } from '../lib/brainStatusLine';
import type { ResumeState } from '../model/types';

type ResumeRowProps = {
  form: SettingsFormState;
};

const STATUS_TEXT: Record<ResumeState, string> = {
  idle: 'PDF or Word, up to 5 MB.',
  uploading: 'Uploading…',
  invalid: 'Use a PDF or Word file up to 5 MB.',
  failed: "Couldn't upload. Check your connection and try again.",
};

const BRAIN_TONE_CLASS: Record<BrainStatusTone, string> = {
  muted: 'text-xs text-muted-foreground',
  error: 'text-xs text-destructive',
};

function BrainStatusLine({ form }: ResumeRowProps) {
  const retry = useAsyncAction();
  const line = brainStatusLine(form.values.resume !== null, form.brainResume);
  if (!line) return null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <p role="status" className={BRAIN_TONE_CLASS[line.tone]}>{line.text}</p>
      {line.showRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={retry.isPending}
          aria-busy={retry.isPending}
          onClick={() => void retry.run(form.retryBrainResume)}
        >
          <PendingLabel isPending={retry.isPending} label="Retry" pendingLabel="Retrying…" />
        </Button>
      )}
    </div>
  );
}

function ReplaceResumeDialog({ form }: ResumeRowProps) {
  const current = form.values.resume?.fileName ?? 'your resume';
  const next = form.replacement?.name ?? 'the new file';

  return (
    <ConfirmDialog
      open={form.replacement !== null}
      onOpenChange={form.setReplaceOpen}
      title="Replace your resume?"
      description={`${next} will replace ${current}. The old file will be deleted.`}
      confirmLabel="Replace"
      pendingLabel="Uploading…"
      errorText="Couldn't upload. Use a PDF or Word file up to 5 MB and check your connection."
      onConfirm={form.confirmReplace}
    />
  );
}

export function ResumeRow({ form }: ResumeRowProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { resume } = form.values;
  const status = form.resumeState;
  const isUploading = status === 'uploading';
  const isProblem = status === 'invalid' || status === 'failed';

  return (
    <div className="flex flex-col gap-2">
      <p className="type-overline">Resume</p>
      <div className="flex flex-wrap items-center gap-3 rounded-card border p-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg border bg-surface-subtle">
          <FileText className="size-[18px] text-muted-foreground" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          {resume ? (
            <>
              <p className="truncate text-sm font-medium">{resume.fileName}</p>
              <p className="text-xs text-muted-foreground tabular-nums">Updated {formatDate(resume.updatedAt, DISPLAY_TIME_ZONE)}</p>
            </>
          ) : (
            <p className="text-sm text-ink-secondary">No resume yet. Add one so matches can be scored.</p>
          )}
        </div>
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={isUploading}
          aria-busy={isUploading}
          onClick={() => inputRef.current?.click()}
        >
          {!isUploading && <Upload data-icon="inline-start" aria-hidden />}
          <PendingLabel isPending={isUploading} label={resume ? 'Replace' : 'Add resume'} pendingLabel="Uploading…" />
        </Button>
        {resume && !isUploading && (
          <ConfirmDeleteDialog
            actionLabel="Remove"
            pendingLabel="Removing…"
            itemName={resume.fileName}
            title="Remove your resume?"
            description={`${resume.fileName} will be deleted. Matches can't be scored against it until you add one again.`}
            onConfirm={form.removeResume}
          />
        )}
        <input
          ref={inputRef}
          type="file"
          accept={RESUME_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) form.pickResume(file);
            event.target.value = '';
          }}
        />
      </div>
      <p
        role={isProblem ? 'alert' : 'status'}
        className={isProblem ? 'text-xs text-destructive' : 'text-xs text-muted-foreground'}
      >
        {STATUS_TEXT[status]}
      </p>
      <BrainStatusLine form={form} />
      <ReplaceResumeDialog form={form} />
    </div>
  );
}
