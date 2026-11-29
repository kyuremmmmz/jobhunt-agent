'use client';

import type { ReactElement, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useAsyncAction, type AsyncAction } from '@/shared/hooks/useAsyncAction';
import { PendingLabel } from './PendingLabel';

export type ConfirmTone = 'default' | 'destructive';

/** A button that opens the dialog. Leave it out to open the dialog from code. */
export type ConfirmTrigger = {
  button: ReactElement;
  content: ReactNode;
};

export type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  /** e.g. "Delete". */
  confirmLabel: string;
  /** e.g. "Deleting…". */
  pendingLabel: string;
  /** Shown inside the dialog when onConfirm resolves to false. */
  errorText: string;
  onConfirm: AsyncAction;
  tone?: ConfirmTone;
  trigger?: ConfirmTrigger;
};

/** Asks before a change, shows it running, and closes only once it succeeded. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pendingLabel,
  errorText,
  onConfirm,
  tone = 'default',
  trigger,
}: ConfirmDialogProps) {
  const action = useAsyncAction();

  function changeOpen(nextOpen: boolean) {
    if (action.isPending) return;
    if (!nextOpen) action.reset();
    onOpenChange(nextOpen);
  }

  async function confirm() {
    const succeeded = await action.run(onConfirm);
    if (succeeded) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      {trigger && <DialogTrigger render={trigger.button}>{trigger.content}</DialogTrigger>}
      <DialogContent className="p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg/[26px] font-semibold">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {action.status === 'failed' && (
          <p role="alert" className="text-sm text-destructive">
            {errorText}
          </p>
        )}
        <DialogFooter className="-mx-6 -mb-6 px-6">
          <Button type="button" variant="outline" size="lg" disabled={action.isPending} onClick={() => changeOpen(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={tone === 'destructive' ? 'destructive' : 'default'}
            size="lg"
            disabled={action.isPending}
            aria-busy={action.isPending}
            onClick={() => void confirm()}
          >
            <PendingLabel isPending={action.isPending} label={confirmLabel} pendingLabel={pendingLabel} />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
