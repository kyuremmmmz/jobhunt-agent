import { SendHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type CompanionComposerProps = {
  draft: string;
  onDraftChange: (value: string) => void;
  onSubmit: () => void;
};

export function CompanionComposer({ draft, onDraftChange, onSubmit }: CompanionComposerProps) {
  return (
    <form
      className="border-t p-4"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="flex items-center gap-2 rounded-panel border bg-card p-1.5 pl-3 shadow-[0_4px_12px_rgb(0_0_0/0.02)] focus-within:border-ring">
        <label htmlFor="companion-draft" className="sr-only">
          Ask your companion
        </label>
        <Input
          id="companion-draft"
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          placeholder="Ask your companion…"
          autoComplete="off"
          className="h-8 border-0 px-0 shadow-none focus-visible:ring-0"
        />
        <Button type="submit" size="icon" aria-label="Send" disabled={!draft.trim()}>
          <SendHorizontal className="size-4" aria-hidden />
        </Button>
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Review AI suggestions before using them.
      </p>
    </form>
  );
}
