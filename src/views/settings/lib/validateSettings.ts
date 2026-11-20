import type { Settings, SettingsErrors } from '../model/types';

// Whole dollars, with or without thousands separators: "90000" or "90,000".
const SALARY_PATTERN = /^(\d+|\d{1,3}(,\d{3})+)$/;

export function validateSettings(values: Settings): SettingsErrors {
  const errors: SettingsErrors = {};
  if (!values.fullName.trim()) errors.fullName = 'Enter your name.';
  const salary = values.minSalary.trim();
  if (salary && !SALARY_PATTERN.test(salary)) errors.minSalary = 'Use whole dollars, like 90,000.';
  if (values.arrangements.length === 0) errors.arrangements = 'Pick at least one work arrangement.';
  return errors;
}

export function hasErrors(errors: SettingsErrors) {
  return Object.keys(errors).length > 0;
}

export function isSameSettings(a: Settings, b: Settings) {
  return JSON.stringify(a) === JSON.stringify(b);
}
