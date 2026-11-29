import { Building2, ChevronDown } from 'lucide-react';
import { EligibilityBadge, formatJobMeta, type JobMatchDetail } from '@/entities/job';
import { cn } from '@/lib/utils';
import { MatchDetailBody } from './MatchDetailBody';
import { PrepareApplicationLink } from './PrepareApplicationLink';
import { RemoveMatchButton } from './RemoveMatchButton';
import { SaveJobButton } from './SaveJobButton';

type JobMatchCardProps = {
  job: JobMatchDetail;
  isSelected: boolean;
  isExpanded: boolean;
  isSaved: boolean;
  isSaving: boolean;
  onSelect: () => void;
  onToggleExpanded: () => void;
  onToggleSaved: () => void;
  onRemove: () => Promise<boolean>;
};

export function JobMatchCard({
  job,
  isSelected,
  isExpanded,
  isSaved,
  isSaving,
  onSelect,
  onToggleExpanded,
  onToggleSaved,
  onRemove,
}: JobMatchCardProps) {
  const detailId = `match-detail-${job.id}`;

  return (
    <li
      className={cn(
        'relative rounded-card border bg-card shadow-card transition-colors duration-150',
        isSelected && 'xl:border-2 xl:border-l-4 xl:border-primary',
      )}
    >
      <div className="flex items-start gap-4 p-4 sm:p-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg border bg-surface-subtle text-ink-secondary">
          <Building2 className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px]/[22px] font-semibold">
            {/* Desktop: the whole card selects the role for the side panel. */}
            <button
              type="button"
              onClick={onSelect}
              aria-current={isSelected ? 'true' : undefined}
              className="text-left outline-none xl:after:absolute xl:after:inset-0 xl:after:rounded-card focus-visible:underline"
            >
              {job.title}
            </button>
          </h3>
          <p className="text-xs/[18px] text-ink-secondary">{formatJobMeta(job)}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-sm font-semibold text-primary tabular-nums">{job.matchScore}% match</span>
            <EligibilityBadge eligibility={job.eligibility} />
          </div>
        </div>
        <SaveJobButton title={job.title} isSaved={isSaved} isSaving={isSaving} onToggle={onToggleSaved} className="relative z-10" />
      </div>
      <div className="border-t px-4 py-3 sm:px-5 xl:hidden">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={detailId}
          onClick={onToggleExpanded}
          className="flex min-h-11 w-full items-center justify-between text-sm font-medium text-primary"
        >
          {isExpanded ? 'Hide match details' : 'View match details'}
          <ChevronDown className={cn('size-4 transition-transform duration-150', isExpanded && 'rotate-180')} aria-hidden />
        </button>
        {isExpanded && (
          <div id={detailId} className="flex flex-col gap-6 pt-3 pb-2">
            <MatchDetailBody job={job} />
            <PrepareApplicationLink job={job} />
            <RemoveMatchButton job={job} onRemove={onRemove} />
          </div>
        )}
      </div>
    </li>
  );
}
