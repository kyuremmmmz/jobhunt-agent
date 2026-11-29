'use client';

import { useEffect, useState } from 'react';
import type { QueryState } from '@/shared/model/queryState';
import type { BrainResumeStatus } from '../model/types';

const BRAIN_RESUME_API = '/api/brain/resume';

export type BrainResumeState = QueryState<BrainResumeStatus>;

export type BrainResume = {
  state: BrainResumeState;
  /** After an upload, or Retry: the server copies the current file (none empties the copy). True when it worked. */
  sync: () => Promise<boolean>;
  /** After a removal: the server empties the assistant's copy. True when it worked. */
  clear: () => Promise<boolean>;
};

type StatusBody = {
  status?: BrainResumeStatus;
};

async function readStatus(response: Response): Promise<BrainResumeState> {
  const body: StatusBody | null = await response.json().catch(() => null);
  return response.ok && body?.status ? { status: 'ready', data: body.status } : { status: 'error' };
}

/** Whether the assistant can read the user's resume, and the calls that keep it in step with the file. */
export function useBrainResume(): BrainResume {
  const [state, setState] = useState<BrainResumeState>({ status: 'loading' });

  useEffect(() => {
    const controller = new AbortController();
    fetch(BRAIN_RESUME_API, { signal: controller.signal })
      .then(async (response) => setState(await readStatus(response)))
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: 'error' });
      });
    return () => controller.abort();
  }, []);

  async function call(method: 'POST' | 'DELETE'): Promise<boolean> {
    try {
      const next = await readStatus(await fetch(BRAIN_RESUME_API, { method }));
      setState(next);
      return next.status === 'ready';
    } catch {
      setState({ status: 'error' });
      return false;
    }
  }

  return {
    state,
    sync: () => call('POST'),
    clear: () => call('DELETE'),
  };
}
