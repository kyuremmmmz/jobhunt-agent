import type { ThreadSummary } from '../../../entities/chat-thread/model/types';

/** The requested thread if it is listed, else the newest (the list is newest first), else null for an empty new chat. */
export function pickThread(requested: string | null, threads: ThreadSummary[]): string | null {
  if (requested !== null && threads.some((thread) => thread.id === requested)) return requested;
  return threads[0]?.id ?? null;
}
