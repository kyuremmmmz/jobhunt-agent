import { cn } from '@/lib/utils';

export type TimelineItem = { id: string; title: string; caption: string };

/** The first item is treated as the current event. */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className="relative flex flex-col gap-4 before:absolute before:top-2 before:bottom-2 before:left-[3.5px] before:w-px before:bg-border">
      {items.map((item, index) => (
        <li key={item.id} className="relative flex gap-4">
          <span
            className={cn('relative mt-1.5 size-2 shrink-0 rounded-full', index === 0 ? 'bg-primary' : 'bg-border')}
            aria-hidden
          />
          <div>
            <p className="text-xs/[18px] font-medium">{item.title}</p>
            <p className="text-xs/[18px] text-muted-foreground tabular-nums">{item.caption}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
