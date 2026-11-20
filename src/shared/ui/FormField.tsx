import type { ComponentProps } from 'react';
import { Input } from '@/components/ui/input';

type FormFieldProps = {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  inputMode?: ComponentProps<'input'>['inputMode'];
  autoComplete?: string;
  onChange: (value: string) => void;
};

export function FormField({ id, label, value, error, hint, inputMode, autoComplete, onChange }: FormFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input
        id={id}
        value={value}
        inputMode={inputMode}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className="h-10 px-3"
      />
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
