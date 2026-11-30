/** The site a link goes to, without "www." — or null when the URL can't be parsed. */
export function linkHostname(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, '') || null;
  } catch {
    return null;
  }
}
