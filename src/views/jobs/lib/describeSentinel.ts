import type { JobPostingsStatus } from '@/entities/job';
import type { SentinelView } from '../model/types';

/** What sits under the postings list for each pagination status. */
export function describeSentinel(status: JobPostingsStatus, loadedCount: number): SentinelView {
  if (status === 'CanLoadMore') {
    return {
      button: {
        label: 'Load more',
        isBusy: false,
      },
      endText: null,
    };
  }

  if (status === 'LoadingMore') {
    return {
      button: {
        label: 'Loading more…',
        isBusy: true,
      },
      endText: null,
    };
  }

  if (status === 'Exhausted' && loadedCount > 0) {
    return {
      button: null,
      endText: "That's everything from the last 30 days.",
    };
  }

  return {
    button: null,
    endText: null,
  };
}
