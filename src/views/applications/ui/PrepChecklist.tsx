import { Spinner } from '@/components/ui/spinner';
import type { ChecklistItem } from '@/entities/application';
import { cn } from '@/lib/utils';

type PrepChecklistProps = {
  idPrefix: string;
  items: ChecklistItem[];
  isSaving: (itemId: string) => boolean;
  onToggle: (itemId: string) => void;
};

export function PrepChecklist({ idPrefix, items, isSaving, onToggle }: PrepChecklistProps) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const id = `${idPrefix}-${item.id}`;
        const isItemSaving = isSaving(item.id);
        return (
          <li key={item.id}>
            <label htmlFor={id} className="flex min-h-10 cursor-pointer items-start gap-3 rounded-lg px-1 py-2 text-sm hover:bg-surface-subtle">
              <input
                id={id}
                type="checkbox"
                checked={item.done}
                disabled={isItemSaving}
                aria-busy={isItemSaving}
                onChange={() => onToggle(item.id)}
                className="mt-0.5 size-4 shrink-0 accent-primary"
              />
              <span className={cn('flex-1', item.done && 'text-muted-foreground line-through')}>{item.label}</span>
              {isItemSaving && <Spinner className="mt-0.5 size-3.5 text-muted-foreground" aria-label="Saving" />}
            </label>
          </li>
        );
      })}
    </ul>
  );
}
