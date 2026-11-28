import { handleChatStream } from '@mastra/ai-sdk'
import { toAISdkMessages } from '@mastra/ai-sdk/ui'
import { createUIMessageStreamResponse } from 'ai'
import { mastra } from '@/mastra'
import { NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { RequestContext } from '@mastra/core/request-context'
import { decideAccess } from '@/shared/lib/decideAccess'

// Registry key from src/mastra/index.ts; used by both the stream and the history load.
const AGENT_ID = 'assistantAgent'
const THREAD_ID = 'assistant-thread'
const RESOURCE_ID = 'jobhunt-chat'

// Defense in depth: the proxy already guards this route; re-check the owner before touching Mastra.
async function guardOwner(req: Request) {
  const { userId } = await auth()
  const decision = decideAccess({
    path: new URL(req.url).pathname,
    userId,
    ownerId: process.env.OWNER_CLERK_USER_ID,
  })
  if (decision === 'allow') return null
  return NextResponse.json(
    { error: decision === 'forbidden' ? 'Forbidden' : 'Unauthorized' },
    { status: decision === 'forbidden' ? 403 : 401 },
  )
}

export async function POST(req: Request) {
  const denied = await guardOwner(req)
  if (denied) return denied
  const params = await req.json()
  // Built server-side and passed after the body spread, so a client-sent requestContext is overwritten.
  // Holds a getter, never the token itself; the tool fetches it on demand.
  const { sessionClaims, getToken } = await auth()
  const requestContext = new RequestContext()
  requestContext.set('getConvexToken', (): Promise<string | null> =>
    // Same choice as convex/react-clerk: Convex integration (aud=convex) vs the 'convex' JWT template.
    getToken(sessionClaims?.aud === 'convex' ? undefined : { template: 'convex' }).catch(() => null),
  )
  const stream = await handleChatStream({
    mastra,
    agentId: AGENT_ID,
    version: 'v7',
    params: {
      ...params,
      requestContext,
      memory: {
        ...params.memory,
        thread: THREAD_ID,
        resource: RESOURCE_ID,
      },
    },
  })
  return createUIMessageStreamResponse({ stream })
}

export async function GET(req: Request) {
  const denied = await guardOwner(req)
  if (denied) return denied
  const memory = await mastra.getAgentById(AGENT_ID).getMemory()
  let response = null

  try {
    response = await memory?.recall({
      threadId: THREAD_ID,
      resourceId: RESOURCE_ID,
    })
  } catch {
    console.log('No previous messages found.')
  }

  const uiMessages = toAISdkMessages(response?.messages || [], { version: 'v7' })

  return NextResponse.json(uiMessages)
}
