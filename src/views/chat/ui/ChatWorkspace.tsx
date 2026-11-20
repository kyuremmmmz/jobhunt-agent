import { Conversation, ConversationContent, ConversationScrollButton } from '@/components/ai-elements/conversation';
import { useAssistantChat } from '../hooks/useAssistantChat';
import { ChatComposer } from './ChatComposer';
import { ChatEmptyState } from './ChatEmptyState';
import { ChatMessage } from './ChatMessage';
import { ChatStatusLine } from './ChatStatusLine';
import { ConversationRail } from './ConversationRail';

export function ChatWorkspace({ initialDraft }: { initialDraft: string }) {
  const chat = useAssistantChat(initialDraft);
  const lastId = chat.messages.at(-1)?.id;

  return (
    // Cancels the shell's content padding so the thread fills the space between top bar and tab bar.
    <div className="-mx-4 -mt-6 -mb-[88px] flex h-[calc(100dvh-124px)] sm:-mx-8 sm:-mt-8 lg:-mb-8 lg:h-[calc(100dvh-72px)]">
      <ConversationRail />
      <section aria-label="Conversation" className="flex min-w-0 flex-1 flex-col">
        <Conversation>
          <ConversationContent className="mx-auto w-full max-w-3xl gap-6 px-4 py-6 sm:px-8">
            {chat.historyFailed && (
              <p className="text-xs text-muted-foreground">Earlier messages couldn’t be loaded. New messages still work.</p>
            )}
            {chat.messages.length === 0 && !chat.isBusy ? (
              <ChatEmptyState onPick={chat.setDraft} />
            ) : (
              chat.messages.map((message) => (
                <ChatMessage key={message.id} message={message} isStreaming={chat.status === 'streaming' && message.id === lastId} />
              ))
            )}
            <ChatStatusLine chat={chat} />
          </ConversationContent>
          <ConversationScrollButton aria-label="Scroll to latest message" />
        </Conversation>
        <ChatComposer chat={chat} />
      </section>
    </div>
  );
}
