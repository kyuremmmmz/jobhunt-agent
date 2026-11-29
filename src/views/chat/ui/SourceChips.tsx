import type { SourceChip } from '../lib/collectSources';

const MAX_VISIBLE_CHIPS = 6;

type SourceChipsProps = {
  chips: SourceChip[];
};

// "From:" row under a reply: what the answer was read from in this message.
export function SourceChips({ chips }: SourceChipsProps) {
  if (chips.length === 0) return null;
  const visible = chips.slice(0, MAX_VISIBLE_CHIPS);
  const hiddenCount = chips.length - visible.length;

  return (
    <ul className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground" aria-label="Sources">
      <li>From:</li>
      {visible.map((chip) => (
        <li key={`${chip.kind}:${chip.label}`} className="max-w-[24ch] truncate rounded-full border bg-surface-subtle px-2 py-0.5">
          {chip.label}
        </li>
      ))}
      {hiddenCount > 0 ? <li>+{hiddenCount} more</li> : null}
    </ul>
  );
}
