import { NextResponse } from 'next/server'
import { guardUserId } from '../../_lib/guardUserId'
import { getChatMemory, toThreadSummary } from '../_lib/threads'

export async function GET(req: Request): Promise<Response> {
  const session = await guardUserId(req)
  if (session instanceof Response) return session

  const memory = await getChatMemory()
  const result = await memory?.listThreads({
    filter: { resourceId: session.userId },
    orderBy: { field: 'updatedAt', direction: 'DESC' },
    perPage: false,
  })
  const summaries = (result?.threads ?? []).map(toThreadSummary)
  // Re-sorted here so the order never depends on the storage adapter.
  summaries.sort((a, b) => b.updatedAt - a.updatedAt)
  return NextResponse.json(summaries)
}

export async function POST(req: Request): Promise<Response> {
  const session = await guardUserId(req)
  if (session instanceof Response) return session

  const memory = await getChatMemory()
  if (!memory) return NextResponse.json({ error: 'Memory unavailable' }, { status: 503 })
  const thread = await memory.createThread({ resourceId: session.userId })
  return NextResponse.json({ id: thread.id }, { status: 201 })
}
