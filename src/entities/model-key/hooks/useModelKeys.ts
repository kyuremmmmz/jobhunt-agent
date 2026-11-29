'use client';

import { useEffect, useState } from 'react';
import type { QueryState } from '@/shared/model/queryState';
import { toAddKeyOutcome } from '../lib/toAddKeyOutcome';
import type { AddKeyOutcome, MoveDirection, NewModelKey, PublicModelKey } from '../model/types';

const MODEL_KEYS_API = '/api/model-keys';

type CodeBody = {
  code?: string;
};

export type ModelKeysState = QueryState<PublicModelKey[]>;

export type ModelKeys = {
  keys: ModelKeysState;
  add: (input: NewModelKey) => Promise<AddKeyOutcome>;
  /** Resolves to false when the key couldn't be removed. */
  remove: (id: string) => Promise<boolean>;
  /** Resolves to false when the order couldn't be changed. */
  move: (id: string, direction: MoveDirection) => Promise<boolean>;
  reload: () => void;
};

// Every /api/model-keys success answers with the whole public list (never a key string).
async function readKeyList(response: Response): Promise<PublicModelKey[] | null> {
  const data: unknown = await response.json().catch(() => null);
  return Array.isArray(data) ? (data as PublicModelKey[]) : null;
}

async function readCode(response: Response): Promise<string | undefined> {
  const body: CodeBody | null = await response.json().catch(() => null);
  return body?.code;
}

function keyUrl(id: string): string {
  return `${MODEL_KEYS_API}/${encodeURIComponent(id)}`;
}

/** The signed-in user's saved AI keys, in order (first = primary), and the changes the Settings section makes. */
export function useModelKeys(): ModelKeys {
  const [keys, setKeys] = useState<ModelKeysState>({ status: 'loading' });
  const [loadCount, setLoadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(MODEL_KEYS_API, { signal: controller.signal })
      .then(async (response) => {
        const list = response.ok ? await readKeyList(response) : null;
        setKeys(list ? { status: 'ready', data: list } : { status: 'error' });
      })
      .catch(() => {
        if (!controller.signal.aborted) setKeys({ status: 'error' });
      });
    return () => controller.abort();
  }, [loadCount]);

  function reload() {
    setKeys({ status: 'loading' });
    setLoadCount((count) => count + 1);
  }

  /** Applies a changed list from a successful response; false when the response wasn't one. */
  async function applyList(response: Response): Promise<boolean> {
    if (!response.ok) return false;
    const list = await readKeyList(response);
    if (!list) return false;
    setKeys({ status: 'ready', data: list });
    return true;
  }

  async function add(input: NewModelKey): Promise<AddKeyOutcome> {
    try {
      const response = await fetch(MODEL_KEYS_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (response.ok) return (await applyList(response)) ? 'saved' : 'failed';
      return toAddKeyOutcome(response.status, await readCode(response));
    } catch {
      return 'failed';
    }
  }

  async function remove(id: string): Promise<boolean> {
    try {
      return await applyList(await fetch(keyUrl(id), { method: 'DELETE' }));
    } catch {
      return false;
    }
  }

  async function move(id: string, direction: MoveDirection): Promise<boolean> {
    try {
      const response = await fetch(keyUrl(id), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ direction }),
      });
      return await applyList(response);
    } catch {
      return false;
    }
  }

  return { keys, add, remove, move, reload };
}
