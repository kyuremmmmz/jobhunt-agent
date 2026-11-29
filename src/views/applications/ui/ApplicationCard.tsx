import { Building2, ChevronDown } from 'lucide-react';
import { StageBadge, type ApplicationDetail } from '@/entities/application';
import { cn } from '@/lib/utils';
import { formatDate } from '@/shared/lib/date';
import type { ApplicationsPageState } from '../hooks/useApplicationsPage';
import { ApplicationDetailBody } from './ApplicationDetailBody';
import { DeleteApplicationButton } from './DeleteApplicationButton';
import { UpdateStatusMenu } from './UpdateStatusMenu';

type ApplicationCardProps = {
  application: ApplicationDetail;
  page: Pick<ApplicationsPageState, 'timeZone' | 'toggleChecklistItem' | 'setStage' | 'expandedId' | 'toggleExpanded' | 'remove'>;
};

export function ApplicationCard({ application, page }: ApplicationCardProps) {
  const isExpanded = page.expandedId === application.id;
  const detailId = `application-detail-${application.id}`;

  return (
    <li className="rounded-card border bg-card shadow-card">
      <div className="flex flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg border bg-surface-subtle text-ink-secondary">
            <Building2 className="size-[18px]" aria-hidden />
          </span>
          <div className="min-w-0">
            <h3 className="text-[15px]/[22px] font-semibold">{application.role}</h3>
            <p className="text-xs/[18px] text-ink-secondary">{application.company}</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <StageBadge stage={application.stage} />
          <span className="text-xs text-muted-foreground tabular-nums">
            {application.appliedAt ? `Applied ${formatDate(application.appliedAt, page.timeZone)}` : 'Not applied yet'}
          </span>
        </div>
        <div className="flex flex-wrap gap-3">
          <UpdateStatusMenu stage={application.stage} onChange={(stage) => page.setStage(application.id, stage)} />
          <DeleteApplicationButton application={application} onDelete={page.remove} />
        </div>
      </div>
      <div className="border-t px-4 py-2 sm:px-5">
        <button
          type="button"
          aria-expanded={isExpanded}
          aria-controls={detailId}
          onClick={() => page.toggleExpanded(application.id)}
          className="flex min-h-11 w-full items-center justify-between text-sm font-medium text-primary"
        >
          {isExpanded ? 'Hide next steps' : 'Next steps and timeline'}
          <ChevronDown className={cn('size-4 transition-transform duration-150', isExpanded && 'rotate-180')} aria-hidden />
        </button>
        {isExpanded && (
          <div id={detailId} className="flex flex-col gap-6 pt-2 pb-4">
            <ApplicationDetailBody application={application} page={page} idPrefix={application.id} />
          </div>
        )}
      </div>
    </li>
  );
}
