'use client';

import { useEffect } from 'react';
import { Conversation, ConversationContent, ConversationScrollButton } from '@/components/ai-elements/conversation';
import { useAssistantChat, type ThreadHandoff } from '../hooks/useAssistantChat';
import { ChatComposer } from './ChatComposer';
import { ChatEmptyState } from './ChatEmptyState';
import { ChatMessage } from './ChatMessage';
import { ChatStatusLine } from './ChatStatusLine';

type ChatThreadProps = {
  threadId: string | null;
  initialDraft: string;
  notice: string | null;
  handoff: ThreadHandoff;
  /** Fires when a response finishes, so the rail can pick up the new title and order. */
  onTurnFinished: () => void;
};

/** One open conversation. The parent keys it by chat, so switching threads starts from a clean state. */
export function ChatThread({ threadId, initialDraft, notice, handoff, onTurnFinished }: ChatThreadProps) {
  const chat = useAssistantChat(threadId, initialDraft, handoff);
  const lastId = chat.messages.at(-1)?.id;
  const { isBusy } = chat;
  const hasMessages = chat.messages.length > 0;

  useEffect(() => {
    if (!isBusy && hasMessages) onTurnFinished();
    // Only the busy -> idle edge matters; onTurnFinished changes identity on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBusy]);

  return (
    <section aria-label="Conversation" className="flex min-w-0 flex-1 flex-col">
      <Conversation>
        <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-4 py-6 sm:px-8">
          {notice && (
            <p role="status" className="text-xs text-muted-foreground">
              {notice}
            </p>
          )}
          {chat.historyFailed && (
            <p className="text-xs text-muted-foreground">Earlier messages couldn’t be loaded. New messages still work.</p>
          )}
          {chat.messages.length === 0 && !chat.isBusy ? (
            <ChatEmptyState onPick={chat.setDraft} />
          ) : (
            chat.messages.map((message) => (
              <ChatMessage
                key={message.id}
                message={message}
                isStreaming={chat.status === 'streaming' && message.id === lastId}
                isLastMessage={message.id === lastId}
                isBusy={chat.isBusy}
                onApprovalResponse={chat.respondToApproval}
              />
            ))
          )}
          <ChatStatusLine chat={chat} />
        </ConversationContent>
        <ConversationScrollButton aria-label="Scroll to latest message" />
      </Conversation>
      <ChatComposer chat={chat} />
    </section>
  );
}
