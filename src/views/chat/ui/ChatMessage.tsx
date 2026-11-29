import type { UIMessage } from 'ai';
import { MessageResponse } from '@/components/ai-elements/message';
import { JobMatchResultCard } from '@/entities/job';
import { AssistantAvatar } from '@/shared/ui';
import type { ApprovalResponse } from '../lib/approvalRequest';
import { collectSavedNotes, collectSources } from '../lib/collectSources';
import { groupMessageParts } from '../lib/groupMessageParts';
import { ApprovalCard } from './ApprovalCard';
import { SavedNoteChip } from './SavedNoteChip';
import { SourceChips } from './SourceChips';
import { ToolActivity } from './ToolActivity';

type ChatMessageProps = {
  message: UIMessage;
  isStreaming: boolean;
  /** Only the last message's approval cards can still be answered. */
  isLastMessage: boolean;
  /** A request is in flight (an approval answer shows as pending meanwhile). */
  isBusy: boolean;
  onApprovalResponse: (response: ApprovalResponse) => void;
};

export function ChatMessage({ message, isStreaming, isLastMessage, isBusy, onApprovalResponse }: ChatMessageProps) {
  const blocks = groupMessageParts(message, { isLastMessage });
  if (blocks.length === 0) return null;

  if (message.role === 'user') {
    return (
      <div className="ml-auto max-w-[85%] rounded-panel border bg-surface-subtle px-4 py-3 text-sm/[22px] whitespace-pre-wrap">
        {blocks.map((block) => (block.kind === 'text' ? <p key={block.key}>{block.text}</p> : null))}
      </div>
    );
  }

  // Chips only appear once the reply is done, so they never flicker while tools are still running.
  const sources = isStreaming ? [] : collectSources(message.parts);
  const savedNotes = isStreaming ? [] : collectSavedNotes(message.parts);

  return (
    <div className="flex gap-3">
      <AssistantAvatar />
      <div className="flex min-w-0 max-w-[70ch] flex-1 flex-col gap-3 pt-1 text-sm/[22px]">
        <span className="sr-only">Assistant:</span>
        {blocks.map((block) => {
          if (block.kind === 'text') {
            return (
              <MessageResponse key={block.key} isAnimating={isStreaming}>
                {block.text}
              </MessageResponse>
            );
          }
          if (block.kind === 'match') return <JobMatchResultCard key={block.key} result={block.result} />;
          if (block.kind === 'approval') {
            return (
              <ApprovalCard key={block.key} request={block.request} isSending={isBusy} onRespond={onApprovalResponse} />
            );
          }
          if (block.kind === 'note') {
            return (
              <p key={block.key} className="text-xs text-muted-foreground">
                {block.text}
              </p>
            );
          }
          return <ToolActivity key={block.key} parts={block.parts} />;
        })}
        <SourceChips chips={sources} />
        {savedNotes.map((pageName) => (
          <SavedNoteChip key={pageName} pageName={pageName} />
        ))}
      </div>
    </div>
  );
}
