import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

/** The assistant's identity mark: a blue rounded square with a sparkle, never a human avatar. */
export function AssistantAvatar({ className }: { className?: string }) {
  return (
    <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground', className)}>
      <Sparkles className="size-4" aria-hidden />
    </span>
  );
}
