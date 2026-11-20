import { Building2 } from 'lucide-react';
import { StageBadge, type ApplicationDetail } from '@/entities/application';
import { cn } from '@/lib/utils';
import { formatDate } from '@/shared/lib/date';

type ApplicationsTableProps = {
  applications: ApplicationDetail[];
  selectedId?: string;
  timeZone: string;
  onSelect: (id: string) => void;
};

const HEAD = 'px-4 py-3 text-left type-overline';

export function ApplicationsTable({ applications, selectedId, timeZone, onSelect }: ApplicationsTableProps) {
  return (
    <table className="hidden w-full text-sm xl:table">
      <thead className="border-b bg-surface-subtle">
        <tr>
          <th scope="col" className={HEAD}>Role and company</th>
          <th scope="col" className={HEAD}>Status</th>
          <th scope="col" className={HEAD}>Applied</th>
          <th scope="col" className={HEAD}>Next action</th>
        </tr>
      </thead>
      <tbody className="divide-y">
        {applications.map((application) => {
          const isSelected = application.id === selectedId;
          return (
            <tr key={application.id} className={cn('relative transition-colors duration-150 hover:bg-surface-subtle', isSelected && 'bg-accent/50 hover:bg-accent/50')}>
              <td className="px-4 py-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg border bg-card text-ink-secondary">
                    <Building2 className="size-[18px]" aria-hidden />
                  </span>
                  <div className="min-w-0">
                    {/* The stretched button makes the whole row select the application. */}
                    <button
                      type="button"
                      onClick={() => onSelect(application.id)}
                      aria-current={isSelected ? 'true' : undefined}
                      className="text-left font-semibold outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
                    >
                      {application.role}
                    </button>
                    <p className="text-xs/[18px] text-ink-secondary">{application.company}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-4"><StageBadge stage={application.stage} /></td>
              <td className="px-4 py-4 text-ink-secondary tabular-nums">
                {application.appliedAt ? formatDate(application.appliedAt, timeZone) : 'Not yet'}
              </td>
              <td className="px-4 py-4">
                <p className="font-medium">{application.nextAction?.label ?? 'None set'}</p>
                {application.nextAction && (
                  <p className="text-xs/[18px] text-muted-foreground tabular-nums">
                    {application.nextAction.dueAt ? `Due ${formatDate(application.nextAction.dueAt, timeZone)}` : 'No due date'}
                  </p>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
