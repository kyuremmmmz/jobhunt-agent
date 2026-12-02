import { useEffect, useRef, useState } from 'react';

export type CopyStatus = 'idle' | 'copied' | 'failed';

const RESET_AFTER_MS = 2000;

/** Copies text to the clipboard and reports the result for a couple of seconds, so a button can say "Copied". */
export function useCopyText() {
  const [status, setStatus] = useState<CopyStatus>('idle');
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  function show(next: CopyStatus) {
    clearTimeout(resetTimer.current);
    setStatus(next);
    resetTimer.current = setTimeout(() => setStatus('idle'), RESET_AFTER_MS);
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      show('copied');
    } catch {
      // No clipboard access (insecure origin, permission denied): say so instead of failing silently.
      show('failed');
    }
  }

  return { status, copy };
}
