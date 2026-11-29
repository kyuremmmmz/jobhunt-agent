import type { guardSignedIn } from './guardSignedIn'

type SignedInSession = Exclude<Awaited<ReturnType<typeof guardSignedIn>>, Response>

type TokenSource = Pick<SignedInSession, 'sessionClaims' | 'getToken'>

/**
 * A fresh Convex token for the signed-in user.
 * Same choice as convex/react-clerk: Convex integration (aud=convex) vs the 'convex' JWT template.
 * Mint fresh: a bare getToken() returns the request's session token (<=60s old), which can expire
 * before the work runs. Errors propagate so callers can log them.
 */
export function mintConvexToken(session: TokenSource): Promise<string | null> {
  return session.sessionClaims?.aud === 'convex'
    ? session.getToken({ expiresInSeconds: 120 })
    : session.getToken({ template: 'convex' })
}
