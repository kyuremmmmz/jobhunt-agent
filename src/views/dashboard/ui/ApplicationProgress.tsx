import { stageLabel, stageProgress, type ApplicationSummary } from '@/entities/application';
import { Panel, ProgressBar } from '@/shared/ui';

export function ApplicationProgress({ applications }: { applications: ApplicationSummary[] }) {
  return (
    <Panel title="Application progress">
      {applications.length === 0 ? (
        <p className="px-6 py-8 text-sm text-ink-secondary">No applications in progress.</p>
      ) : (
        <ul className="flex flex-col gap-5 p-5 sm:p-6">
          {applications.map((application) => {
            const name = `${application.company} · ${application.role}`;
            return (
              <li key={application.id} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate font-medium">{name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {stageLabel(application.stage)}
                  </span>
                </div>
                <ProgressBar value={stageProgress(application.stage)} label={`${name} progress`} />
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
