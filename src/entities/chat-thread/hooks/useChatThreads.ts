'use client';

import { useEffect, useState } from 'react';
import type { ThreadListState, ThreadSummary } from '../model/types';

const THREADS_API = '/api/chat/threads';
const NEW_THREAD_TITLE = 'New chat';

type CreatedBody = {
  id?: unknown;
};

export type ChatThreads = {
  threads: ThreadListState;
  /** Resolves to the new thread's id, or null when it couldn't be created. */
  create: () => Promise<string | null>;
  /** Resolves to false when the title couldn't be saved. */
  rename: (id: string, title: string) => Promise<boolean>;
  /** Resolves to false when the conversation couldn't be deleted. */
  remove: (id: string) => Promise<boolean>;
  /** Refetches the list; a loaded list stays on screen meanwhile. */
  reload: () => void;
};

function threadUrl(id: string): string {
  return `${THREADS_API}/${encodeURIComponent(id)}`;
}

function isThreadList(data: unknown): data is ThreadSummary[] {
  return Array.isArray(data);
}

/** The signed-in user's conversations, newest first, and the changes the Conversations rail makes. */
export function useChatThreads(): ChatThreads {
  const [threads, setThreads] = useState<ThreadListState>({ status: 'loading' });
  const [loadCount, setLoadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(THREADS_API, { signal: controller.signal })
      .then(async (response) => {
        const data: unknown = response.ok ? await response.json().catch(() => null) : null;
        setThreads(isThreadList(data) ? { status: 'ready', data } : { status: 'error' });
      })
      .catch(() => {
        if (!controller.signal.aborted) setThreads({ status: 'error' });
      });
    return () => controller.abort();
  }, [loadCount]);

  function reload() {
    // A loaded list stays visible while it refreshes; only a failed one goes back to loading.
    setThreads((current) => (current.status === 'ready' ? current : { status: 'loading' }));
    setLoadCount((count) => count + 1);
  }

  function updateList(change: (list: ThreadSummary[]) => ThreadSummary[]) {
    setThreads((current) => (current.status === 'ready' ? { status: 'ready', data: change(current.data) } : current));
  }

  async function create(): Promise<string | null> {
    try {
      const response = await fetch(THREADS_API, { method: 'POST' });
      if (!response.ok) return null;
      const body: CreatedBody | null = await response.json().catch(() => null);
      if (typeof body?.id !== 'string') return null;
      const created: ThreadSummary = { id: body.id, title: NEW_THREAD_TITLE, updatedAt: Date.now() };
      updateList((list) => [created, ...list]);
      return created.id;
    } catch {
      return null;
    }
  }

  async function rename(id: string, title: string): Promise<boolean> {
    try {
      const response = await fetch(threadUrl(id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title }),
      });
      if (!response.ok) return false;
      // The server trims and caps the title, so take its version of the list.
      reload();
      return true;
    } catch {
      return false;
    }
  }

  async function remove(id: string): Promise<boolean> {
    try {
      const response = await fetch(threadUrl(id), { method: 'DELETE' });
      // Already gone (deleted in another tab) counts as deleted.
      if (!response.ok && response.status !== 404) return false;
      updateList((list) => list.filter((thread) => thread.id !== id));
      return true;
    } catch {
      return false;
    }
  }

  return { threads, create, rename, remove, reload };
}
