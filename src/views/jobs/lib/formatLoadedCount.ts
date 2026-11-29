/** "25+" while more pages exist, "71" once everything is loaded. */
export function formatLoadedCount(count: number, isComplete: boolean): string {
  return isComplete ? String(count) : `${count}+`;
}
