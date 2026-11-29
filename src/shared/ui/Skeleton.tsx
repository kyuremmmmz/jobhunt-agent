import { cn } from '@/lib/utils';

type SkeletonBlockProps = {
  className?: string;
};

type CardListSkeletonProps = {
  count?: number;
};

const DEFAULT_CARD_COUNT = 3;

/** One grey placeholder bar. Size it with width/height classes. */
export function SkeletonBlock({ className }: SkeletonBlockProps) {
  return <span className={cn('block animate-pulse rounded-lg bg-surface-subtle', className)} />;
}

/** Placeholder cards for any list of cards (jobs, postings, applications). */
export function CardListSkeleton({ count = DEFAULT_CARD_COUNT }: CardListSkeletonProps) {
  return (
    <ul className="flex flex-col gap-3" aria-hidden>
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="flex flex-col gap-3 rounded-card border bg-card p-5 shadow-card">
          <SkeletonBlock className="h-4 w-1/2" />
          <SkeletonBlock className="h-3 w-2/3" />
          <SkeletonBlock className="h-5 w-1/3" />
        </li>
      ))}
    </ul>
  );
}

/** Whole-page placeholder: title, description, and a card list. Used by route loading states. */
export function PageSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <p role="status" className="sr-only">Loading…</p>
      <div className="flex flex-col gap-2" aria-hidden>
        <SkeletonBlock className="h-8 w-48" />
        <SkeletonBlock className="h-4 w-80 max-w-full" />
      </div>
      <CardListSkeleton />
    </div>
  );
}
