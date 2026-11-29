import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useInfiniteScroll } from '../hooks/useInfiniteScroll';
import type { JobsBrowserState } from '../hooks/useJobsBrowser';
import { JobPostingCard } from './JobPostingCard';

type JobPostingsListProps = {
  postings: JobsBrowserState['postings'];
};

const PLACEHOLDER_COUNT = 3;
const NOTICE = 'rounded-card border bg-card px-6 py-10 text-center text-sm text-ink-secondary shadow-card';

function PostingsPlaceholder() {
  return (
    <>
      <p role="status" className="sr-only">Loading postings…</p>
      <ul className="flex flex-col gap-3" aria-hidden>
        {Array.from({ length: PLACEHOLDER_COUNT }, (_, index) => (
          <li key={index} className="flex flex-col gap-3 rounded-card border bg-card p-5 shadow-card">
            <span className="h-4 w-1/2 rounded-lg bg-surface-subtle" />
            <span className="h-3 w-2/3 rounded-lg bg-surface-subtle" />
            <span className="h-5 w-1/3 rounded-lg bg-surface-subtle" />
          </li>
        ))}
      </ul>
    </>
  );
}

function PostingsSentinel({ postings }: JobPostingsListProps) {
  const { status, loadMore, loadedCount } = postings;
  const sentinelRef = useInfiniteScroll({
    canLoadMore: status === 'CanLoadMore',
    onLoadMore: loadMore,
  });

  return (
    <div ref={sentinelRef} className="flex min-h-11 items-center justify-center text-sm text-ink-secondary">
      {status === 'CanLoadMore' && (
        <Button variant="outline" size="lg" onClick={loadMore}>
          Load more
        </Button>
      )}
      {status === 'LoadingMore' && <p role="status">Loading more…</p>}
      {status === 'Exhausted' && loadedCount > 0 && <p>That&apos;s everything from the last 30 days.</p>}
    </div>
  );
}

export function JobPostingsList({ postings }: JobPostingsListProps) {
  // Read once per mount; this list renders inside JobsPage's <Suspense>.
  const [now] = useState(() => Date.now());

  if (postings.status === 'LoadingFirstPage') return <PostingsPlaceholder />;

  if (postings.loadedCount === 0) {
    return <p className={NOTICE}>No postings yet. New ones arrive every 6 hours.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      {postings.visible.length === 0 ? (
        <p className={NOTICE}>No loaded postings match these filters.</p>
      ) : (
        <ul className="flex flex-col gap-3" aria-label="New postings">
          {postings.visible.map((posting) => (
            <JobPostingCard key={posting.id} posting={posting} now={now} />
          ))}
        </ul>
      )}
      <PostingsSentinel postings={postings} />
    </div>
  );
}
