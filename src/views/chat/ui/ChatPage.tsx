'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChatWorkspace } from './ChatWorkspace';

// "Prepare application" links arrive with ?draft=…; it pre-fills the composer and is never auto-sent.
function ChatFromUrl() {
  const draft = useSearchParams().get('draft') ?? '';
  return <ChatWorkspace key={draft} initialDraft={draft} />;
}

export function ChatPage() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading assistant…</p>}>
      <ChatFromUrl />
    </Suspense>
  );
}
