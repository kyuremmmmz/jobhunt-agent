export type AccessDecision = 'allow' | 'sign-in' | 'unauthorized';

export const SIGN_IN_PATH = '/sign-in';

const isPublicPath = (path: string) =>
  path === SIGN_IN_PATH || path.startsWith(`${SIGN_IN_PATH}/`);
const isApiPath = (path: string) => path === '/api' || path.startsWith('/api/');

/**
 * Any signed-in Clerk user is allowed. Who can sign up is controlled in Clerk
 * (Configure → Restrictions → Sign-up mode: Restricted).
 */
export function decideAccess({
  path,
  userId,
}: {
  path: string;
  userId: string | null | undefined;
}): AccessDecision {
  if (isPublicPath(path)) return 'allow';
  if (!userId) return isApiPath(path) ? 'unauthorized' : 'sign-in';
  return 'allow';
}
