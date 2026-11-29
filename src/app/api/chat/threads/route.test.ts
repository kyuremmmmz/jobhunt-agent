import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { StorageThreadType } from '@mastra/core/memory'

const authMock = vi.fn()
vi.mock('@clerk/nextjs/server', () => ({ auth: () => authMock() }))

const memory = {
  getThreadById: vi.fn(),
  listThreads: vi.fn(),
  createThread: vi.fn(),
  updateThread: vi.fn(),
  deleteThread: vi.fn(),
  recall: vi.fn(),
}
vi.mock('../../../../mastra', () => ({
  mastra: { getAgentById: () => ({ getMemory: async () => memory }) },
}))
vi.mock('@mastra/ai-sdk/ui', () => ({ toAISdkMessages: () => [] }))
const removePage = vi.fn()
const knowledgeStore = {
  getScopesByAddress: vi.fn(),
  getPageByPath: vi.fn(),
  listChildPages: vi.fn(),
}
vi.mock('../../../../mastra/knowledge', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  knowledge: {
    removePage: (...args: unknown[]) => removePage(...args),
    getStorage: async () => knowledgeStore,
  },
}))

import { GET, POST } from './route'
import { DELETE, PATCH } from './[id]/route'
import { GET as GET_HISTORY } from '../route'

function thread(id: string, resourceId: string, updatedAt = 1): StorageThreadType {
  return { id, resourceId, title: id, createdAt: new Date(0), updatedAt: new Date(updatedAt) }
}

function idContext(id: string) {
  return { params: Promise.resolve({ id }) }
}

function json(method: string, body: unknown): Request {
  return new Request('http://localhost/api/chat/threads', { method, body: JSON.stringify(body) })
}

describe('thread routes', () => {
  beforeEach(() => {
    Object.values(memory).forEach((fn) => fn.mockReset())
    authMock.mockReset()
    authMock.mockResolvedValue({ userId: 'user_1' })
    removePage.mockReset()
    removePage.mockResolvedValue(null)
    memory.getThreadById.mockImplementation(async ({ threadId }: { threadId: string }) =>
      threadId === 'mine' ? thread('mine', 'user_1') : threadId === 'theirs' ? thread('theirs', 'user_2') : null,
    )
  })

  it('lists only the caller threads, newest first', async () => {
    memory.listThreads.mockResolvedValue({ threads: [thread('a', 'user_1', 1), thread('b', 'user_1', 5)] })
    const res = await GET(new Request('http://localhost/api/chat/threads'))
    const body = await res.json()
    expect(body.map((t: { id: string }) => t.id)).toEqual(['b', 'a'])
    const args = memory.listThreads.mock.calls[0][0]
    expect(args.filter).toEqual({ resourceId: 'user_1' })
  })

  it('creates a thread for the caller', async () => {
    memory.createThread.mockResolvedValue(thread('new', 'user_1'))
    const res = await POST(json('POST', {}))
    expect(res.status).toBe(201)
    expect((await res.json()).id).toBe('new')
    expect(memory.createThread.mock.calls[0][0].resourceId).toBe('user_1')
  })

  it('renames an owned thread', async () => {
    memory.updateThread.mockResolvedValue(thread('mine', 'user_1'))
    const res = await PATCH(json('PATCH', { title: '  New   name ' }), idContext('mine'))
    expect(res.status).toBe(200)
    expect(memory.updateThread.mock.calls[0][0]).toMatchObject({ id: 'mine', title: 'New name' })
  })

  it('answers 404 renaming another user thread', async () => {
    const res = await PATCH(json('PATCH', { title: 'x' }), idContext('theirs'))
    expect(res.status).toBe(404)
    expect(memory.updateThread).not.toHaveBeenCalled()
  })

  it('deletes an owned thread', async () => {
    const res = await DELETE(new Request('http://localhost/x', { method: 'DELETE' }), idContext('mine'))
    expect(res.status).toBe(200)
    expect(memory.deleteThread).toHaveBeenCalledWith('mine')
  })

  it('removes the chat takeaway page first, in the caller scope', async () => {
    removePage.mockImplementation(async () => {
      expect(memory.deleteThread).not.toHaveBeenCalled()
      return { id: 'p1' }
    })
    const res = await DELETE(new Request('http://localhost/x', { method: 'DELETE' }), idContext('mine'))
    expect(res.status).toBe(200)
    expect(removePage).toHaveBeenCalledWith({ scope: 'resource:user_1', path: 'chats/mine' })
    expect(memory.deleteThread).toHaveBeenCalledWith('mine')
  })

  it('keeps the thread and answers 500 when the takeaway page cannot be removed', async () => {
    removePage.mockRejectedValue(new Error('storage down'))
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    const res = await DELETE(new Request('http://localhost/x', { method: 'DELETE' }), idContext('mine'))
    expect(res.status).toBe(500)
    expect(memory.deleteThread).not.toHaveBeenCalled()
    logged.mockRestore()
  })

  it('removes child pages of the takeaway page first, then deletes the chat', async () => {
    removePage.mockRejectedValueOnce(new Error('"resource:user_1#chats/mine" has child pages; remove them first.'))
    knowledgeStore.getScopesByAddress.mockResolvedValue([{ id: 'scope_1' }])
    knowledgeStore.getPageByPath.mockResolvedValue({ id: 'page_chat' })
    knowledgeStore.listChildPages.mockImplementation(async ({ parentId }: { parentId: string }) =>
      parentId === 'page_chat' ? { pages: [{ id: 'page_offer', key: 'offer' }] } : { pages: [] },
    )
    const res = await DELETE(new Request('http://localhost/x', { method: 'DELETE' }), idContext('mine'))
    expect(res.status).toBe(200)
    expect(removePage.mock.calls.map(([input]) => input.path)).toEqual(['chats/mine', 'chats/mine/offer', 'chats/mine'])
    expect(memory.deleteThread).toHaveBeenCalledWith('mine')
  })

  it('answers 404 deleting another user thread or a missing one', async () => {
    for (const id of ['theirs', 'nope']) {
      const res = await DELETE(new Request('http://localhost/x', { method: 'DELETE' }), idContext(id))
      expect(res.status).toBe(404)
    }
    expect(memory.deleteThread).not.toHaveBeenCalled()
    expect(removePage).not.toHaveBeenCalled()
  })

  it('answers 404 for history of a foreign or missing thread', async () => {
    for (const id of ['theirs', 'nope']) {
      const res = await GET_HISTORY(new Request(`http://localhost/api/chat?threadId=${id}`))
      expect(res.status).toBe(404)
    }
    expect(memory.recall).not.toHaveBeenCalled()
  })

  it('answers 404 for history without a threadId', async () => {
    const res = await GET_HISTORY(new Request('http://localhost/api/chat'))
    expect(res.status).toBe(404)
  })

  it('loads history for an owned thread with the caller as resource', async () => {
    memory.recall.mockResolvedValue({ messages: [] })
    const res = await GET_HISTORY(new Request('http://localhost/api/chat?threadId=mine'))
    expect(res.status).toBe(200)
    expect(memory.recall).toHaveBeenCalledWith({ threadId: 'mine', resourceId: 'user_1' })
  })
})
