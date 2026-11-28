export type AccessDecision = 'allow' | 'sign-in' | 'unauthorized' | 'forbidden';

const isPublicPath = (path: string) => path === '/sign-in' || path.startsWith('/sign-in/');
const isApiPath = (path: string) => path === '/api' || path.startsWith('/api/');

/** Single-owner access rule. Fails closed when `ownerId` is unset. */
export function decideAccess({
  path,
  userId,
  ownerId,
}: {
  path: string;
  userId: string | null | undefined;
  ownerId: string | undefined;
}): AccessDecision {
  if (isPublicPath(path)) return 'allow';
  if (!userId) return isApiPath(path) ? 'unauthorized' : 'sign-in';
  return ownerId && userId === ownerId ? 'allow' : 'forbidden';
}
