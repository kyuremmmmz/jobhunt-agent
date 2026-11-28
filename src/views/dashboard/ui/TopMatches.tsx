import Link from 'next/link';
import { JobMatchRow, type JobMatchSummary } from '@/entities/job';
import { Panel } from '@/shared/ui';

export function TopMatches({ matches }: { matches: JobMatchSummary[] }) {
  return (
    <Panel
      title="Top matches"
      action={
        <Link href="/jobs" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          View all
        </Link>
      }
    >
      {matches.length === 0 ? (
        <p className="px-6 py-8 text-sm text-ink-secondary">
          No matches yet. Paste a job into{' '}
          <Link href="/chat" className="font-medium text-primary underline-offset-4 hover:underline">
            chat
          </Link>{' '}
          to score it.
        </p>
      ) : (
        <ul className="divide-y">
          {matches.map((match) => (
            <JobMatchRow key={match.id} match={match} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
