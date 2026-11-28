const norm = (s: string) => s.toLowerCase().trim().replace(/\s+/g, ' ');

export function jobDedupeKey(company: string | null, title: string): string {
  return `${norm(company ?? 'unknown')}|${norm(title)}`;
}
