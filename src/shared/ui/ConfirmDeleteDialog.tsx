'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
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

type ConfirmDeleteDialogProps = {
  /** Button text, e.g. "Delete" or "Remove". Also used for the confirm button. */
  actionLabel: string;
  /** Names the thing for screen readers, e.g. "Frontend Engineer at Acme". */
  itemName: string;
  title: string;
  description: string;
  onConfirm: () => void;
  className?: string;
};

/** A delete button that asks first. Deleting can't be undone, so it never runs on one click. */
export function ConfirmDeleteDialog({
  actionLabel,
  itemName,
  title,
  description,
  onConfirm,
  className,
}: ConfirmDeleteDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  function confirm() {
    setIsOpen(false);
    onConfirm();
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger render={<Button variant="destructive" size="lg" className={className} />}>
        <Trash2 data-icon="inline-start" aria-hidden />
        {actionLabel}
        <span className="sr-only">: {itemName}</span>
      </DialogTrigger>
      <DialogContent className="p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg/[26px] font-semibold">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="-mx-6 -mb-6 px-6">
          <Button type="button" variant="outline" size="lg" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button type="button" variant="destructive" size="lg" onClick={confirm}>
            {actionLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
