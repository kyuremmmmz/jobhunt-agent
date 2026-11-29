import { NextResponse } from 'next/server'
import { guardSignedIn } from './guardSignedIn'

type SignedInUser = {
  userId: string
}

/** guardSignedIn plus a narrowed userId: a 401 Response, or the signed-in user's id. */
export async function guardUserId(req: Request): Promise<Response | SignedInUser> {
  const session = await guardSignedIn(req)
  if (session instanceof Response) return session
  if (!session.userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  return { userId: session.userId }
}
