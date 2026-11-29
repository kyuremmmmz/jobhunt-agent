import { NextResponse } from 'next/server'
import { z } from 'zod'
import { mastra } from '../../../../../mastra'
import { knowledge } from '../../../../../mastra/knowledge'
import { guardUserId } from '../../../_lib/guardUserId'
import { removeChatTakeaways } from '../../_lib/takeaways'
import { getChatMemory, loadOwnedThread, titleFrom } from '../../_lib/threads'

// Importing the Mastra instance registers `knowledge` on it, which gives it the storage.
void mastra

type ThreadRouteContext = {
  params: Promise<{ id: string }>
}

const RenameBodySchema = z.object({
  title: z.string().min(1),
})

function notFound(): Response {
  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}

export async function PATCH(req: Request, context: ThreadRouteContext): Promise<Response> {
  const session = await guardUserId(req)
  if (session instanceof Response) return session

  const body = RenameBodySchema.safeParse(await req.json().catch(() => null))
  if (!body.success) return NextResponse.json({ code: 'INVALID_INPUT' }, { status: 400 })
  const { id } = await context.params

  const owned = await loadOwnedThread(session.userId, id)
  if (!owned) return notFound()
  const memory = await getChatMemory()
  await memory?.updateThread({ id, title: titleFrom(body.data.title) })
  return NextResponse.json({ ok: true })
}

export async function DELETE(req: Request, context: ThreadRouteContext): Promise<Response> {
  const session = await guardUserId(req)
  if (session instanceof Response) return session
  const { id } = await context.params

  const owned = await loadOwnedThread(session.userId, id)
  if (!owned) return notFound()
  // Takeaway page (and its child pages) first: if it can't go, the thread stays, so nothing is
  // half-deleted and a retry removes both. A missing page is fine.
  try {
    await removeChatTakeaways(knowledge, session.userId, id)
  } catch {
    console.error('chat takeaway removal failed')
    return NextResponse.json({ code: 'TAKEAWAY_REMOVE_FAILED' }, { status: 500 })
  }
  const memory = await getChatMemory()
  await memory?.deleteThread(id)
  return NextResponse.json({ ok: true })
}
