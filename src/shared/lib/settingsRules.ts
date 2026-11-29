// Settings rules shared by the form and by Convex, so both reject the same input.

// Whole dollars, with or without thousands separators: "90000" or "90,000".
const SALARY_PATTERN = /^(\d+|\d{1,3}(,\d{3})+)$/;

/** Empty is allowed (salary left out of scoring). */
export function isValidSalary(raw: string): boolean {
  const salary = raw.trim();
  return salary === '' || SALARY_PATTERN.test(salary);
}
