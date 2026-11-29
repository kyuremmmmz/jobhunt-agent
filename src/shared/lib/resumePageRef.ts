// The resume page's key and name in Knowledge (src/mastra/knowledge/pages.ts RESUME_PATH / RESUME_PAGE_NAME).
const RESUME_KEY = 'resume';

/**
 * True when a Knowledge page reference names the user's resume page: the path `<scope>#resume`
 * (trailing slashes dropped, as Knowledge does) or the bare name/key `resume`, any case.
 * A raw page id can't be recognised without a lookup.
 */
export function isResumePageRef(ref: unknown): boolean {
  if (typeof ref !== 'string') return false;
  const trimmed = ref.trim().replace(/\/+$/, '');
  if (trimmed.toLowerCase() === RESUME_KEY) return true;
  const hash = trimmed.indexOf('#');
  return hash > 0 && trimmed.slice(hash + 1) === RESUME_KEY;
}
