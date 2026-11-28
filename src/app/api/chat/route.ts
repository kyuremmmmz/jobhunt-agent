import { handleChatStream } from '@mastra/ai-sdk'
import { toAISdkMessages } from '@mastra/ai-sdk/ui'
import { createUIMessageStreamResponse } from 'ai'
import { mastra } from '@/mastra'
import { NextResponse } from 'next/server'
import { RequestContext } from '@mastra/core/request-context'
import { guardSignedIn } from '../_lib/guardSignedIn'

// Registry key from src/mastra/index.ts; used by both the stream and the history load.
const AGENT_ID = 'assistantAgent'
const THREAD_ID = 'assistant-thread'
const RESOURCE_ID = 'jobhunt-chat'

export async function POST(req: Request) {
  const session = await guardSignedIn(req)
  if (session instanceof Response) return session
  const params = await req.json()
  // Built server-side and passed after the body spread, so a client-sent requestContext is overwritten.
  // Holds a getter, never the token itself; the tool fetches it on demand.
  const { sessionClaims, getToken } = session
  const requestContext = new RequestContext()
  requestContext.set('getConvexToken', (): Promise<string | null> =>
    // Same choice as convex/react-clerk: Convex integration (aud=convex) vs the 'convex' JWT template.
    // Mint fresh: a bare getToken() returns the request's session token (<=60s old), which can expire
    // before the save runs. Errors propagate so saveMatchQuietly logs them.
    sessionClaims?.aud === 'convex'
      ? getToken({ expiresInSeconds: 120 })
      : getToken({ template: 'convex' }),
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
  const denied = await guardSignedIn(req)
  if (denied instanceof Response) return denied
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
