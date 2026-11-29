// Page paths inside a user's `resource:<userId>` scope.

export const RESUME_PATH = 'resume';
export const RESUME_PAGE_NAME = 'Resume';
export const RESUME_DESCRIPTION = "The user's resume in Markdown. Pinned: the assistant sees it every turn.";

export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug === '' ? 'unnamed' : slug;
}

export function companyPath(name: string): string {
  return `companies/${slugify(name)}`;
}

export function chatPath(threadId: string): string {
  return `chats/${threadId}`;
}
