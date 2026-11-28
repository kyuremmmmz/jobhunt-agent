import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { decideAccess } from '../../../shared/lib/decideAccess'

type Auth = Awaited<ReturnType<typeof auth>>

/**
 * Sign-in check for every /api handler (defense in depth behind src/proxy.ts).
 * Returns a 401 Response to send back, or the auth object so callers reuse it.
 */
export async function guardSignedIn(req: Request): Promise<Response | Auth> {
  const session = await auth()
  const decision = decideAccess({
    path: new URL(req.url).pathname,
    userId: session.userId,
  })
  if (decision === 'allow') return session
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
