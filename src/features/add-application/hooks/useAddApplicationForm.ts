import { useState } from 'react';
import type { ApplicationStage } from '@/entities/application';

export type NewApplication = { role: string; company: string; stage: ApplicationStage };

type FieldErrors = Partial<Record<'role' | 'company', string>>;

const EMPTY: NewApplication = { role: '', company: '', stage: 'SAVED' };

function validate(values: NewApplication): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.role.trim()) errors.role = 'Enter the role title.';
  if (!values.company.trim()) errors.company = 'Enter the company name.';
  return errors;
}

export function useAddApplicationForm(onAdd: (application: NewApplication) => void) {
  const [isOpen, setIsOpen] = useState(false);
  const [values, setValues] = useState<NewApplication>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});

  function setField<K extends keyof NewApplication>(key: K, value: NewApplication[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
  }

  function openChange(open: boolean) {
    setIsOpen(open);
    if (open) return;
    setValues(EMPTY);
    setErrors({});
  }

  function submit() {
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    onAdd({ ...values, role: values.role.trim(), company: values.company.trim() });
    openChange(false);
  }

  return { isOpen, openChange, values, setField, errors, submit };
}
