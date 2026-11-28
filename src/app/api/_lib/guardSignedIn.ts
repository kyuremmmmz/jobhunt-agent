import { auth } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { decideAccess } from '../../../shared/lib/decideAccess'

type Auth = Awaited<ReturnType<typeof auth>>

/**
 * Owner check for every /api handler (defense in depth behind src/proxy.ts).
 * Returns a 401/403 Response to send back, or the auth object so callers reuse it.
 */
export async function guardOwner(req: Request): Promise<Response | Auth> {
  const session = await auth()
  const decision = decideAccess({
    path: new URL(req.url).pathname,
    userId: session.userId,
    ownerId: process.env.OWNER_CLERK_USER_ID,
  })
  if (decision === 'allow') return session
  return NextResponse.json(
    { error: decision === 'forbidden' ? 'Forbidden' : 'Unauthorized' },
    { status: decision === 'forbidden' ? 403 : 401 },
  )
}
