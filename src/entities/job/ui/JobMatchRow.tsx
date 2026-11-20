import Link from 'next/link';
import { Building2 } from 'lucide-react';
import type { JobMatchSummary } from '../model/types';
import { EligibilityBadge } from './EligibilityBadge';
import { MatchScore } from './MatchScore';

export function JobMatchRow({ match }: { match: JobMatchSummary }) {
  const meta = [match.company, match.workArrangement, match.salary ?? 'Salary not provided'];

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 sm:flex-nowrap sm:px-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg border bg-surface-subtle text-ink-secondary">
        <Building2 className="size-[18px]" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[15px]/[22px] font-semibold">{match.title}</h3>
        <p className="truncate text-xs/[18px] text-ink-secondary">{meta.join(' · ')}</p>
      </div>
      {/* Fixed column widths keep score and verdict aligned from row to row. */}
      <div className="flex w-full items-center justify-between gap-6 pl-14 sm:w-auto sm:justify-end sm:pl-0">
        <div className="w-14 sm:text-right">
          <MatchScore score={match.matchScore} />
        </div>
        <div className="flex w-36 flex-col items-end gap-1.5">
          <EligibilityBadge eligibility={match.eligibility} />
          <Link
            href={`/jobs?match=${match.id}`}
            className="text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            View match<span className="sr-only">: {match.title}</span>
          </Link>
        </div>
      </div>
    </li>
  );
}
