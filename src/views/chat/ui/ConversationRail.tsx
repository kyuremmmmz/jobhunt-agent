import { MessageSquare } from 'lucide-react';

export function ConversationRail() {
  return (
    <nav aria-label="Conversations" className="hidden w-[260px] shrink-0 flex-col gap-3 border-r bg-surface-subtle p-4 lg:flex">
      <h2 className="px-2 pt-2 type-overline">Conversations</h2>
      <p
        aria-current="page"
        className="flex h-10 items-center gap-3 rounded-lg bg-accent px-3 text-sm font-medium text-primary"
      >
        <MessageSquare className="size-4" aria-hidden />
        Current conversation
      </p>
      <p className="px-2 text-xs/[18px] text-muted-foreground">Saved conversations will be listed here.</p>
    </nav>
  );
}
