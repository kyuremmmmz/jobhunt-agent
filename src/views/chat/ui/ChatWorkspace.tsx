'use client';

import { useChatThreads } from '@/entities/chat-thread';
import { useActiveThread } from '../hooks/useActiveThread';
import { ChatThread } from './ChatThread';
import { ConversationRail } from './ConversationRail';

export function ChatWorkspace() {
  const { threads, create, rename, remove, reload } = useChatThreads();
  const active = useActiveThread(threads, reload);

  async function removeThread(id: string): Promise<boolean> {
    active.expectRemoval(id);
    return remove(id);
  }

  return (
    // Cancels the shell's content padding so the thread fills the space between top bar and tab bar.
    <div className="-mx-4 -mt-6 -mb-[88px] flex h-[calc(100dvh-124px)] sm:-mx-8 sm:-mt-8 lg:-mb-8 lg:h-[calc(100dvh-72px)]">
      <ConversationRail
        threads={threads}
        activeThreadId={active.threadId}
        onNewChat={active.startNewChat}
        onOpen={active.dismissNotice}
        onRename={rename}
        onRemove={removeThread}
        onRetry={reload}
      />
      {active.isResolving ? (
        <p role="status" className="flex-1 p-6 text-sm text-muted-foreground">
          Loading assistant…
        </p>
      ) : (
        <ChatThread
          key={active.chatKey}
          threadId={active.threadId}
          initialDraft={active.initialDraft}
          notice={active.notice}
          handoff={{ create, onStarted: active.adopt, onMissing: active.handleMissing }}
          onTurnFinished={reload}
        />
      )}
    </div>
  );
}
