import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { RequestContext } from '@mastra/core/request-context'
import type { ChunkType, MastraStreamTransform } from '@mastra/core/stream'

type StreamOptions = {
  params: {
    requestContext: RequestContext
    memory: Record<string, unknown>
    requireToolApproval?: unknown
    maxSteps?: number
  }
  onError: (error: unknown) => string
  experimentalTransform: MastraStreamTransform
}

const authMock = vi.fn()
vi.mock('@clerk/nextjs/server', () => ({ auth: () => authMock() }))

const readModelKeys = vi.fn()
const { ModelKeyStoreUnavailable } = vi.hoisted(() => ({
  ModelKeyStoreUnavailable: class extends Error {},
}))
vi.mock('../_lib/modelKeyStore', () => ({
  readModelKeys: (...args: unknown[]) => readModelKeys(...args),
  ModelKeyStoreUnavailable,
}))

const handleChatStream = vi.fn()
vi.mock('@mastra/ai-sdk', () => ({
  handleChatStream: (options: StreamOptions) => handleChatStream(options),
}))
vi.mock('@mastra/ai-sdk/ui', () => ({ toAISdkMessages: () => [] }))
vi.mock('ai', () => ({
  createUIMessageStreamResponse: () => new Response('stream'),
}))
const memory = {
  getThreadById: vi.fn(),
  updateThread: vi.fn(),
}
const listSuspendedRuns = vi.fn()
vi.mock('../../../mastra', () => ({
  mastra: { getAgentById: () => ({ getMemory: async () => memory, listSuspendedRuns }) },
}))

import { POST } from './route'
import { MODEL_KEYS_CONTEXT_KEY } from '../../../mastra/models/resolveModels'
import { needsApproval } from '../../../mastra/tools/needsApproval'

const RAW_KEY = 'sk-secret-key-abcd1234'

const storedKey = {
  id: 'k1',
  provider: 'google',
  apiKey: RAW_KEY,
  last4: '1234',
  savedAt: 1,
}

function chatRequest(body: Record<string, unknown> = {}): Request {
  return new Request('http://localhost/api/chat', {
    method: 'POST',
    body: JSON.stringify({ messages: [{ role: 'user', parts: [] }], threadId: 'mine', ...body }),
  })
}

function ownedThread(title?: string) {
  return {
    id: 'mine',
    resourceId: 'user_1',
    title,
    createdAt: new Date(0),
    updatedAt: new Date(0),
  }
}

/** The assistant message useChat resends after Approve: its tool part carries the approval answer. */
function approvalMessage(approvalId: string) {
  return {
    id: 'a1',
    role: 'assistant',
    parts: [
      {
        type: 'tool-matchJob',
        toolCallId: 'call_1',
        state: 'approval-responded',
        input: { jobPosting: 'Dev at Acme' },
        approval: { id: approvalId, approved: true },
      },
    ],
  }
}

function suspendedRun(runId: string, toolCallId: string) {
  return { runId, status: 'suspended', toolCalls: [{ toolCallId, requiresApproval: true }] }
}

function lastStreamOptions(): StreamOptions {
  return handleChatStream.mock.calls.at(-1)?.[0] as StreamOptions
}

describe('POST /api/chat', () => {
  beforeEach(() => {
    authMock.mockReset()
    readModelKeys.mockReset()
    handleChatStream.mockReset()
    memory.getThreadById.mockReset()
    memory.updateThread.mockReset()
    listSuspendedRuns.mockReset()
    listSuspendedRuns.mockResolvedValue({ runs: [], total: 0 })
    memory.getThreadById.mockImplementation(async ({ threadId }: { threadId: string }) =>
      threadId === 'mine' ? ownedThread('Existing') : threadId === 'theirs' ? { ...ownedThread('x'), id: 'theirs', resourceId: 'user_2' } : null,
    )
    authMock.mockResolvedValue({ userId: 'user_1', sessionClaims: {}, getToken: vi.fn() })
    handleChatStream.mockResolvedValue(new ReadableStream())
  })

  it('answers 409 NO_MODEL_KEY before any model call when no key is saved', async () => {
    readModelKeys.mockResolvedValue([])
    const res = await POST(chatRequest())
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({ code: 'NO_MODEL_KEY' })
    expect(handleChatStream).not.toHaveBeenCalled()
  })

  it('answers 503 when the key store is unreachable', async () => {
    readModelKeys.mockRejectedValue(new ModelKeyStoreUnavailable())
    const res = await POST(chatRequest())
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ code: 'KEY_STORE_UNAVAILABLE' })
    expect(handleChatStream).not.toHaveBeenCalled()
  })

  it('puts a key getter on the request context, never the keys themselves', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    await POST(chatRequest())
    const { requestContext } = lastStreamOptions().params
    const getModelKeys = requestContext.get(MODEL_KEYS_CONTEXT_KEY) as () => Promise<unknown>
    expect(typeof getModelKeys).toBe('function')
    await expect(getModelKeys()).resolves.toEqual([storedKey])
    expect(readModelKeys).toHaveBeenCalledOnce()
    const contextValues = JSON.stringify(Object.fromEntries(requestContext.entries()))
    expect(contextValues).not.toContain(RAW_KEY)
  })

  it('sends only the error code to the client and logs only the code', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    await POST(chatRequest())
    const providerError = Object.assign(new Error(`bad key ${RAW_KEY}`), { statusCode: 401 })
    expect(lastStreamOptions().onError(providerError)).toBe('MODEL_KEY_REJECTED')
    expect(JSON.stringify(logged.mock.calls)).not.toContain(RAW_KEY)
    logged.mockRestore()
  })

  it('notes a switch away from the primary key provider', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    await POST(chatRequest())
    const transform = lastStreamOptions().experimentalTransform()
    const writer = transform.writable.getWriter()
    const reader = transform.readable.getReader()
    const stepStart = { type: 'step-start', runId: 'r', from: 'AGENT', payload: { request: {}, provider: 'openai' } }
    void writer.write(stepStart as ChunkType)
    await reader.read()
    const { value } = await reader.read()
    expect(value).toEqual({ type: 'data-model-switch', data: { from: 'Google Gemini', to: 'OpenAI' } })
  })

  it('answers 404 before streaming for a foreign or missing threadId', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    for (const threadId of ['theirs', 'nope', undefined]) {
      const res = await POST(chatRequest({ threadId }))
      expect(res.status).toBe(404)
    }
    expect(handleChatStream).not.toHaveBeenCalled()
  })

  it('sets thread and resource from the owned thread and user, ignoring the body', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    await POST(chatRequest({ resourceId: 'user_2', memory: { thread: 'theirs', resource: 'user_2' } }))
    const { params } = lastStreamOptions()
    expect(params.memory).toMatchObject({ thread: 'mine', resource: 'user_1' })
  })

  it('passes only allowlisted keys to handleChatStream', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    await POST(
      chatRequest({
        resourceId: 'someone_else',
        maxSteps: 999,
        requestContext: { evil: true },
        id: 'c1',
        trigger: 'submit-message',
      }),
    )
    const { params } = lastStreamOptions()
    expect(Object.keys(params).sort()).toEqual([
      'id',
      'maxSteps',
      'memory',
      'messages',
      'requestContext',
      'requireToolApproval',
      'trigger',
    ])
    expect(params.memory).toEqual({ thread: 'mine', resource: 'user_1' })
    expect(params.requestContext.get('evil')).toBeUndefined()
  })

  it('caps each turn at 8 steps and asks before risky tools', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    await POST(chatRequest())
    const { params } = lastStreamOptions()
    expect(params.maxSteps).toBe(8)
    expect(params.requireToolApproval).toBe(needsApproval)
  })

  it('answers 404 to an approval response for a foreign thread, before Mastra runs', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    listSuspendedRuns.mockResolvedValue({ runs: [suspendedRun('run_theirs', 'call_1')], total: 1 })
    const res = await POST(chatRequest({ threadId: 'theirs', messages: [approvalMessage('run_theirs::call_1')] }))
    expect(res.status).toBe(404)
    expect(handleChatStream).not.toHaveBeenCalled()
  })

  it('answers 404 to an approval response whose run is not suspended on the owned thread', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    listSuspendedRuns.mockResolvedValue({ runs: [suspendedRun('run_mine', 'call_1')], total: 1 })
    const res = await POST(chatRequest({ messages: [approvalMessage('run_theirs::call_1')] }))
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ code: 'APPROVAL_NOT_FOUND' })
    expect(listSuspendedRuns).toHaveBeenCalledWith({ threadId: 'mine', resourceId: 'user_1' })
    expect(handleChatStream).not.toHaveBeenCalled()
  })

  it('streams an approval response for a run suspended on the owned thread', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    listSuspendedRuns.mockResolvedValue({ runs: [suspendedRun('run_mine', 'call_1')], total: 1 })
    const message = approvalMessage('run_mine::call_1')
    const res = await POST(chatRequest({ messages: [message], trigger: 'submit-message' }))
    expect(res.status).toBe(200)
    expect(lastStreamOptions().params).toMatchObject({ messages: [message], memory: { thread: 'mine', resource: 'user_1' } })
  })

  it('answers 400 INVALID_INPUT for empty messages', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    const res = await POST(chatRequest({ messages: [] }))
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ code: 'INVALID_INPUT' })
    expect(handleChatStream).not.toHaveBeenCalled()
  })

  it('titles an untitled thread from the first user message', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    memory.getThreadById.mockResolvedValue(ownedThread(''))
    await POST(chatRequest({ messages: [{ role: 'user', parts: [{ type: 'text', text: '  Find   me a job ' }] }] }))
    expect(memory.updateThread).toHaveBeenCalledWith({ id: 'mine', title: 'Find me a job' })
  })

  it('leaves an existing title alone', async () => {
    readModelKeys.mockResolvedValue([storedKey])
    await POST(chatRequest({ messages: [{ role: 'user', parts: [{ type: 'text', text: 'hi' }] }] }))
    expect(memory.updateThread).not.toHaveBeenCalled()
  })
})
