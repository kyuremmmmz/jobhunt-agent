'use client';

import { Suspense } from 'react';
import { ChatWorkspace } from './ChatWorkspace';

// ChatWorkspace reads ?thread= and ?draft= (useSearchParams), so it sits inside Suspense.
export function ChatPage() {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-muted-foreground">Loading assistant…</p>}>
      <ChatWorkspace />
    </Suspense>
  );
}
