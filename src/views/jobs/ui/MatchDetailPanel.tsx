import { Building2, Clock, Globe } from 'lucide-react';
import type { JobMatchDetail } from '@/entities/job';
import { MatchDetailBody } from './MatchDetailBody';
import { PrepareApplicationLink } from './PrepareApplicationLink';
import { RemoveMatchButton } from './RemoveMatchButton';
import { SaveJobButton } from './SaveJobButton';

type MatchDetailPanelProps = {
  job: JobMatchDetail;
  isSaved: boolean;
  isSaving: boolean;
  onToggleSaved: () => void;
  onRemove: () => Promise<boolean>;
};

export function MatchDetailPanel({ job, isSaved, isSaving, onToggleSaved, onRemove }: MatchDetailPanelProps) {
  return (
    <aside
      aria-label={`Match details: ${job.title}`}
      className="sticky top-24 hidden max-h-[calc(100dvh-120px)] flex-col overflow-y-auto rounded-panel border bg-card shadow-card xl:flex"
    >
      <header className="flex flex-col gap-5 border-b p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg/[26px] font-semibold">{job.title}</h2>
            <p className="text-sm font-medium text-primary">{job.company}</p>
          </div>
          <span className="grid size-12 shrink-0 place-items-center rounded-card border bg-surface-subtle text-ink-secondary">
            <Building2 className="size-5" aria-hidden />
          </span>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <li className="flex items-center gap-1.5">
            <Globe className="size-3.5" aria-hidden />
            {job.workArrangement}
          </li>
          <li className="flex items-center gap-1.5">
            <Clock className="size-3.5" aria-hidden />
            {job.employmentType}
          </li>
          <li>{job.salary ?? 'Salary not provided'}</li>
        </ul>
        <div className="flex gap-3">
          <PrepareApplicationLink job={job} />
          <SaveJobButton title={job.title} isSaved={isSaved} isSaving={isSaving} onToggle={onToggleSaved} />
        </div>
        <RemoveMatchButton job={job} onRemove={onRemove} />
      </header>
      <div className="flex flex-col gap-6 p-6">
        <MatchDetailBody job={job} />
      </div>
    </aside>
  );
}
