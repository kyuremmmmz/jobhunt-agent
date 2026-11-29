import { NextResponse } from 'next/server'
import { guardSignedIn } from '../../_lib/guardSignedIn'
import { mintConvexToken } from '../../_lib/convexToken'
import { createResumeDeps } from '../_lib/resumeDeps'
import { refreshResume, syncResume } from '../_lib/syncResume'

const UNAVAILABLE = { code: 'BRAIN_UNAVAILABLE' }

async function signedIn(req: Request) {
  const session = await guardSignedIn(req)
  if (session instanceof Response) return session
  if (!session.userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return { session, userId: session.userId }
}

/** Status of the resume page for Settings: checks the file, emptying or re-copying a stale page first. */
export async function GET(req: Request) {
  const user = await signedIn(req)
  if (user instanceof Response) return user
  try {
    const deps = createResumeDeps(() => mintConvexToken(user.session))
    return NextResponse.json({ status: await syncResume(deps, user.userId) })
  } catch (error) {
    console.error('resume status failed', { reason: error instanceof Error ? error.name : 'unknown' })
    return NextResponse.json(UNAVAILABLE, { status: 503 })
  }
}

/** After an upload, or Retry: copy the current file into the page (no file empties it). */
export async function POST(req: Request) {
  const user = await signedIn(req)
  if (user instanceof Response) return user
  try {
    const deps = createResumeDeps(() => mintConvexToken(user.session))
    return NextResponse.json({ status: await refreshResume(deps, user.userId) })
  } catch (error) {
    console.error('resume sync failed', { reason: error instanceof Error ? error.name : 'unknown' })
    return NextResponse.json(UNAVAILABLE, { status: 503 })
  }
}

/** After a removal: empty the page (a template page cannot be deleted). */
export async function DELETE(req: Request) {
  const user = await signedIn(req)
  if (user instanceof Response) return user
  try {
    const deps = createResumeDeps(async () => null)
    await deps.writePage(user.userId, { body: '', fileVersion: '' })
    return NextResponse.json({ status: 'missing' })
  } catch (error) {
    console.error('resume clear failed', { reason: error instanceof Error ? error.name : 'unknown' })
    return NextResponse.json(UNAVAILABLE, { status: 503 })
  }
}
