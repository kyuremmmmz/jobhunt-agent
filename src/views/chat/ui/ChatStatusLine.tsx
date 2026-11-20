import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AssistantChatState } from '../hooks/useAssistantChat';

type ChatStatusLineProps = {
  chat: Pick<AssistantChatState, 'status' | 'error' | 'wasStopped' | 'retry'>;
};

export function ChatStatusLine({ chat }: ChatStatusLineProps) {
  if (chat.error) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 rounded-card border border-destructive/20 bg-danger-wash px-4 py-3 text-sm text-destructive">
        The assistant couldn’t respond. Your message was kept.
        <Button type="button" variant="outline" size="sm" onClick={chat.retry}>
          <RotateCcw data-icon="inline-start" aria-hidden />
          Retry
        </Button>
      </div>
    );
  }
  const label =
    chat.status === 'submitted' ? 'Thinking…' : chat.status === 'streaming' ? 'Responding…' : chat.wasStopped ? 'Stopped' : null;
  return (
    <p role="status" className="min-h-[18px] pl-11 text-xs text-muted-foreground">
      {label}
    </p>
  );
}
