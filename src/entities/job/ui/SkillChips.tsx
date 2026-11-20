import { cn } from '@/lib/utils';

type SkillChipsProps = {
  label: string;
  skills: string[];
  tone: 'matched' | 'missing';
};

/** Renders nothing when the list is empty, so callers don't need to guard. */
export function SkillChips({ label, skills, tone }: SkillChipsProps) {
  if (skills.length === 0) return null;
  return (
    <div>
      <h4 className="mb-2 type-overline">{label}</h4>
      <ul className="flex flex-wrap gap-1.5">
        {skills.map((skill) => (
          <li
            key={skill}
            className={cn(
              'rounded-md border px-2 py-0.5 text-xs/[18px] font-medium',
              tone === 'matched' ? 'bg-surface-subtle text-foreground' : 'border-transparent bg-warning-wash text-warning',
            )}
          >
            {skill}
          </li>
        ))}
      </ul>
    </div>
  );
}
