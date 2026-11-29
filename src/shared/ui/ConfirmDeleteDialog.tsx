'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AsyncAction } from '@/shared/hooks/useAsyncAction';
import { ConfirmDialog } from './ConfirmDialog';

type ConfirmDeleteDialogProps = {
  /** Button text, e.g. "Delete" or "Remove". Also used for the confirm button. */
  actionLabel: string;
  /** e.g. "Deleting…" or "Removing…". */
  pendingLabel: string;
  /** Names the thing for screen readers, e.g. "Frontend Engineer at Acme". */
  itemName: string;
  title: string;
  description: string;
  /** Resolves to false when the delete failed; the dialog then stays open with an error. */
  onConfirm: AsyncAction;
  className?: string;
};

/** A delete button that asks first. Deleting can't be undone, so it never runs on one click. */
export function ConfirmDeleteDialog({
  actionLabel,
  pendingLabel,
  itemName,
  title,
  description,
  onConfirm,
  className,
}: ConfirmDeleteDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <ConfirmDialog
      open={isOpen}
      onOpenChange={setIsOpen}
      title={title}
      description={description}
      confirmLabel={actionLabel}
      pendingLabel={pendingLabel}
      errorText="Couldn't delete. Check your connection and try again."
      onConfirm={onConfirm}
      tone="destructive"
      trigger={{
        button: <Button variant="destructive" size="lg" className={className} />,
        content: (
          <>
            <Trash2 data-icon="inline-start" aria-hidden />
            {actionLabel}
            <span className="sr-only">: {itemName}</span>
          </>
        ),
      }}
    />
  );
}
