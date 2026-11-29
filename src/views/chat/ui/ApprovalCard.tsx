import { Button } from '@/components/ui/button';
import { PendingLabel } from '@/shared/ui';
import type { ApprovalRequest, ApprovalResponse } from '../lib/approvalRequest';

type ApprovalCardProps = {
  request: ApprovalRequest;
  /** A response is streaming; the chosen button shows its pending label meanwhile. */
  isSending: boolean;
  onRespond: (response: ApprovalResponse) => void;
};

const EXPIRED_TEXT = 'This request expired. Ask again if you still want it.';

/** Asks before a tool call that saves or removes something. Detail is model text, rendered as plain text. */
export function ApprovalCard({ request, isSending, onRespond }: ApprovalCardProps) {
  const { approvalId, title, detail, answer, expired } = request;
  const isAnswered = answer !== null;
  return (
    <section aria-label="Approval needed" className="flex flex-col gap-3 rounded-card border bg-card p-4">
      <div className="flex flex-col gap-1">
        <p className="font-medium">{title}</p>
        <p className="break-words text-ink-secondary">{detail}</p>
      </div>
      {expired ? (
        <p className="text-xs text-muted-foreground">{EXPIRED_TEXT}</p>
      ) : (
        <div className="flex gap-2">
          <Button type="button" size="sm" disabled={isAnswered} onClick={() => onRespond({ approvalId, approved: true })}>
            <PendingLabel isPending={isSending && answer === 'approved'} label="Approve" pendingLabel="Approving…" />
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isAnswered}
            onClick={() => onRespond({ approvalId, approved: false })}
          >
            <PendingLabel isPending={isSending && answer === 'declined'} label="Decline" pendingLabel="Declining…" />
          </Button>
        </div>
      )}
    </section>
  );
}
