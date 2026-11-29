'use client';

import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ThreadListState } from '@/entities/chat-thread';
import { ThreadRow } from './ThreadRow';

type ConversationRailProps = {
  threads: ThreadListState;
  activeThreadId: string | null;
  onNewChat: () => void;
  onOpen: () => void;
  onRename: (id: string, title: string) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
  onRetry: () => void;
};

export function ConversationRail({ threads, activeThreadId, onNewChat, onOpen, onRename, onRemove, onRetry }: ConversationRailProps) {
  return (
    <nav aria-label="Conversations" className="hidden w-[260px] shrink-0 flex-col gap-3 overflow-y-auto border-r bg-surface-subtle p-4 lg:flex">
      <h2 className="px-2 pt-2 type-overline">Conversations</h2>
      <Button type="button" variant="outline" size="lg" onClick={onNewChat}>
        <Plus data-icon="inline-start" aria-hidden />
        New chat
      </Button>
      {threads.status === 'loading' && (
        <p role="status" className="px-2 text-xs/[18px] text-muted-foreground">
          Loading conversations…
        </p>
      )}
      {threads.status === 'error' && (
        <div role="alert" className="flex flex-col items-start gap-2 px-2 text-xs/[18px] text-muted-foreground">
          Couldn’t load conversations.
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
      {threads.status === 'ready' && threads.data.length === 0 && (
        <p className="px-2 text-xs/[18px] text-muted-foreground">Your conversations will be listed here.</p>
      )}
      {threads.status === 'ready' && threads.data.length > 0 && (
        <ul className="flex flex-col gap-1">
          {threads.data.map((thread) => (
            <ThreadRow
              key={thread.id}
              thread={thread}
              isActive={thread.id === activeThreadId}
              onOpen={onOpen}
              onRename={onRename}
              onRemove={onRemove}
            />
          ))}
        </ul>
      )}
    </nav>
  );
}
