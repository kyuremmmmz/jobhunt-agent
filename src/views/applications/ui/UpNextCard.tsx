import { Video } from 'lucide-react';
import type { ApplicationDetail } from '@/entities/application';
import { formatDate, formatTimeRange } from '@/shared/lib/date';
import { DateTile } from '@/shared/ui';

type UpNextCardProps = {
  interview: ApplicationDetail['interview'];
  nextAction: ApplicationDetail['nextAction'];
  timeZone: string;
};

export function UpNextCard({ interview, nextAction, timeZone }: UpNextCardProps) {
  if (interview) {
    return (
      <div className="rounded-card border bg-surface-subtle p-4">
        <div className="flex items-center gap-4">
          <DateTile date={interview.startsAt} timeZone={interview.timeZone} />
          <div className="min-w-0">
            <p className="text-sm font-semibold">{interview.title}</p>
            <p className="text-xs/[18px] text-muted-foreground tabular-nums">
              {formatTimeRange(interview.startsAt, interview.endsAt, interview.timeZone)} ({interview.timeZone})
            </p>
          </div>
        </div>
        {interview.meetingUrl && (
          <a href={interview.meetingUrl} target="_blank" rel="noreferrer" className="mt-3 flex items-center gap-1.5 border-t pt-3 text-sm font-medium text-primary underline-offset-4 hover:underline">
            <Video className="size-4" aria-hidden />
            Join meeting
          </a>
        )}
      </div>
    );
  }
  if (!nextAction) return <p className="text-sm text-ink-secondary">No next step set yet.</p>;
  return (
    <div className="rounded-card border bg-surface-subtle p-4">
      <p className="text-sm font-semibold">{nextAction.label}</p>
      <p className="text-xs/[18px] text-muted-foreground tabular-nums">
        {nextAction.dueAt ? `Due ${formatDate(nextAction.dueAt, timeZone)}` : 'No due date'}
      </p>
    </div>
  );
}
