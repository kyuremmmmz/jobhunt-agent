import type { Interview } from '@/entities/application';
import { formatTimeRange } from '@/shared/lib/date';
import { DateTile, Panel } from '@/shared/ui';

export function UpcomingInterviews({ interviews }: { interviews: Interview[] }) {
  return (
    <Panel title="Upcoming interviews">
      {interviews.length === 0 ? (
        <p className="px-6 py-8 text-sm text-ink-secondary">No interviews scheduled yet.</p>
      ) : (
        <ul className="flex flex-col gap-4 p-5 sm:p-6">
          {interviews.map((interview) => (
            <li key={interview.id} className="flex items-center gap-4">
              <DateTile date={interview.startsAt} timeZone={interview.timeZone} />
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold">
                  {interview.title} · {interview.company}
                </h3>
                <p className="text-xs/[18px] text-muted-foreground tabular-nums">
                  {formatTimeRange(interview.startsAt, interview.endsAt, interview.timeZone)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
