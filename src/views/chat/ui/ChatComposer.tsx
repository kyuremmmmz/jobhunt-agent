import { ArrowUp, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AssistantChatState } from '../hooks/useAssistantChat';

const APPROVAL_HINT = 'Approve or decline the request above to continue.';
const DISCLAIMER = 'AI can make mistakes. Review drafts before submitting applications.';

type ChatComposerProps = {
  chat: Pick<AssistantChatState, 'draft' | 'setDraft' | 'submit' | 'isBusy' | 'stop' | 'needsKey' | 'awaitingApproval'>;
};

export function ChatComposer({ chat }: ChatComposerProps) {
  const isLocked = chat.needsKey || chat.awaitingApproval;
  return (
    <form
      className="border-t bg-card px-4 pt-3 pb-3 sm:px-8"
      onSubmit={(event) => {
        event.preventDefault();
        void chat.submit();
      }}
    >
      <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-panel border bg-card p-2 pl-3 shadow-[0_4px_12px_rgb(0_0_0/0.02)] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-[textarea:disabled]:opacity-50">
        <label htmlFor="assistant-draft" className="sr-only">
          Message the AI assistant
        </label>
        <textarea
          id="assistant-draft"
          rows={1}
          value={chat.draft}
          // Without a saved key the chat can't answer (the banner says why); a pending approval must be
          // answered first (the line below says so).
          disabled={isLocked}
          onChange={(event) => chat.setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            void chat.submit();
          }}
          placeholder="Ask your assistant…"
          className="max-h-40 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-sm/[22px] outline-none [field-sizing:content] placeholder:text-muted-foreground"
        />
        {chat.isBusy ? (
          <Button type="button" variant="outline" size="icon" aria-label="Stop response" onClick={chat.stop}>
            <Square className="size-3.5 fill-current" aria-hidden />
          </Button>
        ) : (
          <Button type="submit" size="icon" aria-label="Send message" disabled={isLocked || !chat.draft.trim()}>
            <ArrowUp className="size-4" aria-hidden />
          </Button>
        )}
      </div>
      <p role="status" className="mt-2 text-center text-xs text-muted-foreground">
        {chat.awaitingApproval ? APPROVAL_HINT : DISCLAIMER}
      </p>
    </form>
  );
}
