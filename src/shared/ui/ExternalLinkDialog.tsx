'use client';

import { Check, Copy, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useCopyText, type CopyStatus } from '@/shared/hooks/useCopyText';
import { linkHostname } from '@/shared/lib/linkHostname';

export type ExternalLinkDialogProps = {
  isOpen: boolean;
  url: string;
  onClose: () => void;
  /** Opens the link in a new tab. */
  onConfirm: () => void;
};

const COPY_LABEL: Record<CopyStatus, string> = {
  idle: 'Copy link',
  copied: 'Copied',
  failed: "Couldn't copy",
};

/** Asks before leaving the app for a link in an AI reply, so the user sees where it really goes. */
export function ExternalLinkDialog({ isOpen, url, onClose, onConfirm }: ExternalLinkDialogProps) {
  const { status, copy } = useCopyText();
  const hostname = linkHostname(url);

  function open() {
    onConfirm();
    onClose();
  }

  return (
    <Dialog open={isOpen} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg/[26px] font-semibold">Open external link?</DialogTitle>
          <DialogDescription>
            This opens {hostname ? <strong className="font-medium text-foreground">{hostname}</strong> : 'a website'}{' '}
            in a new tab. Check the address before you continue.
          </DialogDescription>
        </DialogHeader>
        <p className="rounded-lg border bg-muted/50 px-3 py-2 font-mono text-xs break-all text-muted-foreground">
          {url}
        </p>
        <DialogFooter className="-mx-6 -mb-6 px-6">
          <Button type="button" variant="outline" size="lg" onClick={() => void copy(url)}>
            {status === 'copied' ? <Check data-icon="inline-start" aria-hidden /> : <Copy data-icon="inline-start" aria-hidden />}
            <span aria-live="polite">{COPY_LABEL[status]}</span>
          </Button>
          <Button type="button" size="lg" onClick={open}>
            <ExternalLink data-icon="inline-start" aria-hidden />
            Open link
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
