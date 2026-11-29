import { isValidSalary } from '@/shared/lib/settingsRules';
import type { Settings } from '@/entities/settings';
import type { SettingsErrors } from '../model/types';

export function validateSettings(values: Settings): SettingsErrors {
  const errors: SettingsErrors = {};
  if (!values.fullName.trim()) errors.fullName = 'Enter your name.';
  if (!isValidSalary(values.minSalary)) errors.minSalary = 'Use whole dollars, like 90,000.';
  if (values.arrangements.length === 0) errors.arrangements = 'Pick at least one work arrangement.';
  return errors;
}

export function hasErrors(errors: SettingsErrors) {
  return Object.keys(errors).length > 0;
}

export function isSameSettings(a: Settings, b: Settings) {
  return JSON.stringify(a) === JSON.stringify(b);
}
