import type { QueryState } from '@/shared/model/queryState';

/** One conversation in the rail, as GET /api/chat/threads returns it (newest first). */
export type ThreadSummary = {
  id: string;
  title: string;
  /** Epoch milliseconds. */
  updatedAt: number;
};

export type ThreadListState = QueryState<ThreadSummary[]>;
