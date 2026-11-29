import { useClerk } from '@clerk/nextjs';
import { SIGN_IN_PATH } from '@/shared/lib/decideAccess';

/** Signs the user out of Clerk and lands them on the sign-in page. */
export function useSignOut() {
  const { signOut } = useClerk();
  return () => signOut({ redirectUrl: SIGN_IN_PATH });
}
