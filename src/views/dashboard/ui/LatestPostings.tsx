import { useState } from 'react';
import Link from 'next/link';
import { Building2, ExternalLink } from 'lucide-react';
import { formatPostedAgo, type JobPosting } from '@/entities/job';
import { Panel } from '@/shared/ui';

type LatestPostingsProps = {
  postings: JobPosting[];
  postedToday: number;
};

type PostingRowProps = {
  posting: JobPosting;
  now: number;
};

function PostingRow({ posting, now }: PostingRowProps) {
  const location = posting.location ?? 'Location not listed';
  const meta = [posting.company, location, formatPostedAgo(posting.postedAt, now)].join(' · ');

  return (
    <li className="flex items-center gap-4 px-5 py-4 sm:px-6">
      <span className="hidden size-10 shrink-0 place-items-center rounded-lg border bg-surface-subtle text-ink-secondary sm:grid">
        <Building2 className="size-[18px]" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[15px]/[22px] font-semibold">{posting.title}</h3>
        <p className="truncate text-xs/[18px] text-ink-secondary">{meta}</p>
      </div>
      <a
        href={posting.applyUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="flex shrink-0 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
      >
        Apply<span className="sr-only">: {posting.title} at {posting.company}</span>
        <ExternalLink className="size-3.5" aria-hidden />
      </a>
    </li>
  );
}

export function LatestPostings({ postings, postedToday }: LatestPostingsProps) {
  // Read once per mount; the dashboard content renders inside <Suspense>.
  const [now] = useState(() => Date.now());

  return (
    <Panel
      title={`New postings · ${postedToday} today`}
      action={
        <Link href="/jobs" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          View all
        </Link>
      }
    >
      {postings.length === 0 ? (
        <p className="px-6 py-8 text-sm text-ink-secondary">No postings yet. New ones arrive every 6 hours.</p>
      ) : (
        <ul className="divide-y">
          {postings.map((posting) => (
            <PostingRow key={posting.id} posting={posting} now={now} />
          ))}
        </ul>
      )}
    </Panel>
  );
}
