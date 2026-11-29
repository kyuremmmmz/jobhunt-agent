import { handleChatStream } from '@mastra/ai-sdk'
import { toAISdkMessages } from '@mastra/ai-sdk/ui'
import { createUIMessageStreamResponse } from 'ai'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { MASTRA_THREAD_ID_KEY, RequestContext } from '@mastra/core/request-context'
import { mastra } from '../../../mastra'
import { toChatErrorCode } from '../../../mastra/models/chatErrorCode'
import {
  MODEL_KEYS_CONTEXT_KEY,
  type GetModelKeys,
} from '../../../mastra/models/resolveModels'
import { needsApproval } from '../../../mastra/tools/needsApproval'
import { APPROVAL_NOT_FOUND } from '../../../shared/config/chatErrorCodes'
import type { StoredModelKey } from '../../../shared/model/modelKey'
import { guardSignedIn } from '../_lib/guardSignedIn'
import { guardUserId } from '../_lib/guardUserId'
import { mintConvexToken } from '../_lib/convexToken'
import { createResumeDeps } from '../brain/_lib/resumeDeps'
import { ensureResume } from '../brain/_lib/syncResume'
import { createModelSwitchTransform } from './_lib/modelSwitch'
import { approvalTargetsOf } from './_lib/approvals'
import { getChatMemory, isSuspendedOnThread, loadOwnedThread, titleFrom } from './_lib/threads'
import { ModelKeyStoreUnavailable, readModelKeys } from '../_lib/modelKeyStore'

type ChatStreamParams = Parameters<typeof handleChatStream>[0]['params']

// Registry key from src/mastra/index.ts; used by both the stream and the history load.
const AGENT_ID = 'assistantAgent'

// Caps model calls per turn so the assistant can't loop through tools on the user's tokens.
const MAX_STEPS_PER_TURN = 8

/** The user's saved keys, or the error Response to send back (409 none saved, 503 Clerk down). */
async function loadModelKeys(userId: string): Promise<StoredModelKey[] | Response> {
  try {
    const keys = await readModelKeys(userId)
    if (keys.length === 0) {
      return NextResponse.json({ code: 'NO_MODEL_KEY' }, { status: 409 })
    }
    return keys
  } catch (error) {
    if (error instanceof ModelKeyStoreUnavailable) {
      return NextResponse.json({ code: 'KEY_STORE_UNAVAILABLE' }, { status: 503 })
    }
    throw error
  }
}

/** Streams a fixed code to the client; provider errors can carry request details, so log the code only. */
function toClientError(error: unknown): string {
  const code = toChatErrorCode(error)
  console.error('chat stream failed', { code })
  return code
}

// Allowlist of what useChat sends and we use. Zod strips every other key, so a client cannot
// reach Mastra execution options (resourceId, maxSteps, requestContext, resumeData, runId, ...).
// An Approve / Decline answer needs nothing extra: it rides inside `messages` as a tool part.
const ChatBodySchema = z.object({
  messages: z.array(z.unknown()).min(1),
  id: z.string().optional(),
  trigger: z.string().optional(),
  threadId: z.string().optional(),
})

function notFound(): Response {
  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}

type MessagePart = { type?: string; text?: string }
type ChatMessage = { role?: string; content?: unknown; parts?: MessagePart[] }

/** Text of the first user message (UI parts or plain content), or '' when there is none. */
function firstUserText(messages: unknown): string {
  if (!Array.isArray(messages)) return ''
  const first = (messages as ChatMessage[]).find((message) => message?.role === 'user')
  if (!first) return ''
  if (typeof first.content === 'string') return first.content
  const parts = first.parts ?? []
  return parts
    .filter((part) => part.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join(' ')
}

export async function POST(req: Request) {
  const session = await guardSignedIn(req)
  if (session instanceof Response) return session
  const { userId, sessionClaims, getToken } = session
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const keys = await loadModelKeys(userId)
  if (keys instanceof Response) return keys
  const body = ChatBodySchema.safeParse(await req.json().catch(() => null))
  if (!body.success) return NextResponse.json({ code: 'INVALID_INPUT' }, { status: 400 })
  const { threadId, messages, id, trigger } = body.data
  // Mastra would silently create an unknown thread, so check ownership before streaming.
  if (!threadId) return notFound()
  const thread = await loadOwnedThread(userId, threadId)
  if (!thread) return notFound()
  // An approval answer resumes a run named by the client; it must be suspended on this thread.
  // Its own 404 body, so the client doesn't treat a stale answer as a deleted thread and navigate away.
  const approvals = approvalTargetsOf(messages)
  if (approvals.length > 0 && !(await isSuspendedOnThread(approvals, threadId, userId))) {
    return NextResponse.json({ code: APPROVAL_NOT_FOUND }, { status: 404 })
  }
  if (!thread.title?.trim()) {
    const memory = await getChatMemory()
    await memory?.updateThread({ id: threadId, title: titleFrom(firstUserText(messages)) })
  }
  // A new chat should know a resume uploaded before the brain existed; best effort, 5 s cap, never throws.
  const getConvexToken = (): Promise<string | null> => mintConvexToken({ sessionClaims, getToken })
  await ensureResume(createResumeDeps(getConvexToken), userId)
  // Built server-side; the body schema keeps only messages, id, trigger and threadId, so a client can't send one.
  // Holds getters, never the token or the keys; tools and agents call them on demand.
  const requestContext = new RequestContext()
  requestContext.set('getConvexToken', getConvexToken)
  // The thread was ownership-checked above; the instructions use it for the takeaway page path.
  requestContext.set(MASTRA_THREAD_ID_KEY, threadId)
  // Keys were read once above; every agent and guard in this request resolves models from this getter.
  const getModelKeys: GetModelKeys = async () => keys
  requestContext.set(MODEL_KEYS_CONTEXT_KEY, getModelKeys)
  const stream = await handleChatStream({
    mastra,
    agentId: AGENT_ID,
    version: 'v7',
    onError: toClientError,
    // Tells the chat when a backup key answered because the primary failed.
    experimentalTransform: createModelSwitchTransform(keys[0].provider),
    params: {
      messages,
      id,
      trigger,
      requestContext,
      memory: {
        thread: threadId,
        resource: userId,
      },
      maxSteps: MAX_STEPS_PER_TURN,
      // matchJob, Knowledge page delete / move / merge, resume page edits and note removal pause for Approve / Decline.
      requireToolApproval: needsApproval,
    } as ChatStreamParams,
  })
  return createUIMessageStreamResponse({ stream })
}

export async function GET(req: Request) {
  const session = await guardUserId(req)
  if (session instanceof Response) return session
  const threadId = new URL(req.url).searchParams.get('threadId')
  if (!threadId) return notFound()
  const thread = await loadOwnedThread(session.userId, threadId)
  if (!thread) return notFound()
  const memory = await getChatMemory()
  let response = null

  try {
    response = await memory?.recall({
      threadId,
      resourceId: session.userId,
    })
  } catch {
    console.log('No previous messages found.')
  }

  const uiMessages = toAISdkMessages(response?.messages || [], { version: 'v7' })

  return NextResponse.json(uiMessages)
}
