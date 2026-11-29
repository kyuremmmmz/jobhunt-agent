import { useState } from 'react';

export type AsyncActionStatus = 'idle' | 'pending' | 'failed';

/** An action that resolves to false when it didn't succeed. */
export type AsyncAction = () => Promise<boolean>;

export type AsyncActionState = {
  status: AsyncActionStatus;
  isPending: boolean;
  /** Runs the action and resolves to whether it succeeded. */
  run: (action: AsyncAction) => Promise<boolean>;
  reset: () => void;
};

/** Tracks one in-flight change so buttons can say "Saving…" and errors can show. */
export function useAsyncAction(): AsyncActionState {
  const [status, setStatus] = useState<AsyncActionStatus>('idle');

  async function run(action: AsyncAction): Promise<boolean> {
    setStatus('pending');
    const succeeded = await action();
    setStatus(succeeded ? 'idle' : 'failed');
    return succeeded;
  }

  return {
    status,
    isPending: status === 'pending',
    run,
    reset: () => setStatus('idle'),
  };
}
