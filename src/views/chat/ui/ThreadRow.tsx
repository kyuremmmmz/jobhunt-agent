'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { MessageSquare, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ThreadSummary } from '@/entities/chat-thread';
import { cn } from '@/lib/utils';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';
import { ConfirmDeleteDialog, PendingLabel } from '@/shared/ui';

type ThreadRowProps = {
  thread: ThreadSummary;
  isActive: boolean;
  onOpen: () => void;
  onRename: (id: string, title: string) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
};

const ROW_BASE = 'flex min-h-10 items-center gap-1 rounded-lg pr-1 transition-colors duration-150';
const ACTIONS_VISIBILITY = 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100';

type RenameFormProps = {
  thread: ThreadSummary;
  onRename: (id: string, title: string) => Promise<boolean>;
  onDone: () => void;
};

// Enter saves, Escape cancels; the title only changes once the server accepts it.
function RenameForm({ thread, onRename, onDone }: RenameFormProps) {
  const [title, setTitle] = useState(thread.title);
  const saving = useAsyncAction();

  async function save(event: FormEvent) {
    event.preventDefault();
    const trimmed = title.trim();
    if (trimmed === '' || trimmed === thread.title) {
      onDone();
      return;
    }
    const saved = await saving.run(() => onRename(thread.id, trimmed));
    if (saved) onDone();
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-1 py-1">
      <div className="flex items-center gap-1">
        <label htmlFor={`rename-${thread.id}`} className="sr-only">
          Conversation name
        </label>
        <Input
          id={`rename-${thread.id}`}
          autoFocus
          value={title}
          disabled={saving.isPending}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onDone();
          }}
          className="h-8 text-sm"
        />
        <Button type="submit" size="sm" disabled={saving.isPending}>
          <PendingLabel isPending={saving.isPending} label="Save" pendingLabel="Saving…" />
        </Button>
      </div>
      {saving.status === 'failed' && (
        <p role="alert" className="px-1 text-xs text-destructive">
          Couldn’t rename. Try again.
        </p>
      )}
    </form>
  );
}

export function ThreadRow({ thread, isActive, onOpen, onRename, onRemove }: ThreadRowProps) {
  const [isRenaming, setIsRenaming] = useState(false);

  if (isRenaming) {
    return (
      <li>
        <RenameForm thread={thread} onRename={onRename} onDone={() => setIsRenaming(false)} />
      </li>
    );
  }

  return (
    <li className={cn('group', ROW_BASE, isActive ? 'bg-accent' : 'hover:bg-accent/60')}>
      <Link
        href={`/chat?thread=${encodeURIComponent(thread.id)}`}
        onClick={onOpen}
        aria-current={isActive ? 'page' : undefined}
        className={cn(
          'flex min-h-10 min-w-0 flex-1 items-center gap-3 rounded-lg px-3 text-sm',
          isActive ? 'font-medium text-primary' : 'text-foreground',
        )}
      >
        <MessageSquare className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{thread.title}</span>
      </Link>
      <div className={cn('flex shrink-0 items-center gap-1 transition-opacity duration-150', isActive ? 'opacity-100' : ACTIONS_VISIBILITY)}>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={`Rename ${thread.title}`} onClick={() => setIsRenaming(true)}>
          <Pencil aria-hidden />
        </Button>
        <ConfirmDeleteDialog
          actionLabel="Delete"
          pendingLabel="Deleting…"
          itemName={thread.title}
          title="Delete this conversation?"
          description={`“${thread.title}” and its messages will be removed. This can’t be undone.`}
          onConfirm={() => onRemove(thread.id)}
          className="h-7 px-2 text-xs"
        />
      </div>
    </li>
  );
}
