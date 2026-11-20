import { useState } from 'react';

// Local-only until the assistant backend is wired: sent prompts are kept in state.
export function useCompanionDraft() {
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState<string[]>([]);

  function submit() {
    const text = draft.trim();
    if (!text) return;
    setSent((previous) => [...previous, text]);
    setDraft('');
  }

  return { draft, setDraft, sent, submit };
}
