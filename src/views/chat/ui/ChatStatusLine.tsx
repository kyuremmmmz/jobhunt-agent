import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { START_CHAT_FAILED_TEXT, type AssistantChatState } from '../hooks/useAssistantChat';

type ChatStatusLineProps = {
  chat: Pick<AssistantChatState, 'status' | 'startFailed' | 'errorView' | 'needsKey' | 'wasStopped' | 'retry'>;
};

const ALERT_TONE = 'border-destructive/20 bg-danger-wash text-destructive';
// No key yet is a setup step, not a failure, so it isn't shown in red.
const SETUP_TONE = 'bg-card text-foreground';

export function ChatStatusLine({ chat }: ChatStatusLineProps) {
  const { errorView } = chat;
  if (chat.startFailed) {
    return (
      <div role="alert" className={cn('rounded-card border px-4 py-3 text-sm', ALERT_TONE)}>
        {START_CHAT_FAILED_TEXT}
      </div>
    );
  }
  if (errorView) {
    return (
      <div
        role="alert"
        className={cn('flex flex-wrap items-center gap-3 rounded-card border px-4 py-3 text-sm', chat.needsKey ? SETUP_TONE : ALERT_TONE)}
      >
        {errorView.text}
        {errorView.showSettingsLink && (
          <Button render={<Link href="/settings" />} variant="outline" size="sm">
            Open Settings
          </Button>
        )}
        {errorView.showRetry && (
          <Button type="button" variant="outline" size="sm" onClick={chat.retry}>
            <RotateCcw data-icon="inline-start" aria-hidden />
            Retry
          </Button>
        )}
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
