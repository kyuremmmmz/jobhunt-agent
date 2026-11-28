export function describeNewMatches(count: number): string {
  if (count <= 0) return 'No new matches in the last 24 hours.';
  return `Your agent found ${count} new match${count === 1 ? '' : 'es'} in the last 24 hours.`;
}
