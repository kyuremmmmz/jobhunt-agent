import { Building2 } from 'lucide-react';
import { StageBadge, type ApplicationDetail } from '@/entities/application';
import type { ApplicationsPageState } from '../hooks/useApplicationsPage';
import { ApplicationDetailBody } from './ApplicationDetailBody';
import { DeleteApplicationButton } from './DeleteApplicationButton';
import { UpdateStatusMenu } from './UpdateStatusMenu';

type ApplicationDetailPanelProps = {
  application: ApplicationDetail;
  page: Pick<ApplicationsPageState, 'timeZone' | 'toggleChecklistItem' | 'setStage' | 'remove'>;
};

export function ApplicationDetailPanel({ application, page }: ApplicationDetailPanelProps) {
  return (
    <aside
      aria-label={`Application details: ${application.role}`}
      className="sticky top-24 hidden max-h-[calc(100dvh-120px)] flex-col overflow-y-auto rounded-panel border bg-card shadow-card xl:flex"
    >
      <header className="flex flex-col gap-4 border-b p-6">
        <StageBadge stage={application.stage} />
        <div>
          <h2 className="text-lg/[26px] font-semibold">{application.role}</h2>
          <p className="flex items-center gap-1.5 text-sm text-ink-secondary">
            <Building2 className="size-4" aria-hidden />
            {application.company}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <UpdateStatusMenu stage={application.stage} onChange={(stage) => page.setStage(application.id, stage)} />
          <DeleteApplicationButton application={application} onDelete={page.remove} />
        </div>
      </header>
      <div className="flex flex-col gap-6 p-6">
        <ApplicationDetailBody application={application} page={page} idPrefix="panel" />
      </div>
    </aside>
  );
}
