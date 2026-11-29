import { useState } from 'react';
import type { ApplicationStage } from '@/entities/application';
import { useAsyncAction } from '@/shared/hooks/useAsyncAction';

export type NewApplication = { role: string; company: string; stage: ApplicationStage };

type FieldErrors = Partial<Record<'role' | 'company', string>>;

const EMPTY: NewApplication = { role: '', company: '', stage: 'SAVED' };

function validate(values: NewApplication): FieldErrors {
  const errors: FieldErrors = {};
  if (!values.role.trim()) errors.role = 'Enter the role title.';
  if (!values.company.trim()) errors.company = 'Enter the company name.';
  return errors;
}

/** Resolves to false when the application couldn't be saved. */
export type AddApplication = (application: NewApplication) => Promise<boolean>;

export function useAddApplicationForm(onAdd: AddApplication) {
  const [isOpen, setIsOpen] = useState(false);
  const action = useAsyncAction();
  const [values, setValues] = useState<NewApplication>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});

  function setField<K extends keyof NewApplication>(key: K, value: NewApplication[K]) {
    setValues((previous) => ({ ...previous, [key]: value }));
  }

  function openChange(open: boolean) {
    if (action.isPending) return;
    setIsOpen(open);
    if (open) return;
    setValues(EMPTY);
    setErrors({});
    action.reset();
  }

  // Stays open until saved, so a failed save keeps what was typed.
  async function submit() {
    const nextErrors = validate(values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const application: NewApplication = {
      ...values,
      role: values.role.trim(),
      company: values.company.trim(),
    };
    const isAdded = await action.run(() => onAdd(application));
    if (!isAdded) return;
    setIsOpen(false);
    setValues(EMPTY);
  }

  return {
    isOpen,
    openChange,
    values,
    setField,
    errors,
    submit,
    isPending: action.isPending,
    hasFailed: action.status === 'failed',
  };
}
