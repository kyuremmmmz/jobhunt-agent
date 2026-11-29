'use client';

import { useRef } from 'react';
import { FileText, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DISPLAY_TIME_ZONE } from '@/shared/config/time';
import { formatDate } from '@/shared/lib/date';
import { RESUME_ACCEPT } from '../config/settingsOptions';
import type { ResumeFile } from '@/entities/settings';
import type { ResumeState } from '../model/types';

type ResumeRowProps = {
  resume: ResumeFile | null;
  status: ResumeState;
  onReplace: (file: File) => void;
};

const STATUS_TEXT: Record<ResumeState, string> = {
  idle: 'PDF or Word, up to 5 MB.',
  uploading: 'Uploading…',
  invalid: 'Use a PDF or Word file up to 5 MB.',
  failed: "Couldn't upload. Check your connection and try again.",
};

export function ResumeRow({ resume, status, onReplace }: ResumeRowProps) {
  const inputRef = useRef<HTMLInputElement>(null);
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
        <Button type="button" variant="outline" size="lg" disabled={isUploading} onClick={() => inputRef.current?.click()}>
          <Upload data-icon="inline-start" aria-hidden />
          {resume ? 'Replace' : 'Add resume'}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={RESUME_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onReplace(file);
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
    </div>
  );
}
