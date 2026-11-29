import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LibSQLStore } from '@mastra/libsql'
import { describe, expect, it, vi } from 'vitest'
import { chatPath, createKnowledge, userScope } from '../../../../mastra/knowledge'
import { removeChatTakeaways } from './takeaways'

const USER = 'user_1'
const SCOPE = userScope(USER)

function tempKnowledge() {
  const dir = mkdtempSync(join(tmpdir(), 'takeaways-'))
  return createKnowledge(new LibSQLStore({ id: 'takeaways-test', url: `file:${join(dir, 'brain.db')}` }))
}

async function pageAt(brain: ReturnType<typeof createKnowledge>, path: string[]) {
  const store = await brain.getStorage()
  const [scope] = await store.getScopesByAddress([SCOPE])
  return store.getPageByPath({ scopeId: scope.id, path, read: 'all' })
}

describe('removeChatTakeaways', () => {
  it('removes the chat page', async () => {
    const brain = tempKnowledge()
    await brain.upsertPage({ scope: SCOPE, path: chatPath('t1'), name: 'Chat', body: 'takeaway' })
    await removeChatTakeaways(brain, USER, 't1')
    expect(await pageAt(brain, ['chats', 't1'])).toBeNull()
  })

  it('is fine when there is no chat page', async () => {
    const brain = tempKnowledge()
    await expect(removeChatTakeaways(brain, USER, 'none')).resolves.toBeUndefined()
  })

  it('removes child pages first, keyed or not, so a chat with sub-pages can still be deleted', async () => {
    const brain = tempKnowledge()
    await brain.upsertPage({ scope: SCOPE, path: `${chatPath('t1')}/offer/details`, name: 'Details', body: 'd' })
    const parent = await pageAt(brain, ['chats', 't1'])
    const store = await brain.getStorage()
    const unkeyed = await store.createPage({ parentId: parent!.id, name: 'Loose note page', provenance: { author: 'test' } })
    // The storage logs the first, refused removal of a page with children.
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})

    await removeChatTakeaways(brain, USER, 't1')
    logged.mockRestore()

    expect(await pageAt(brain, ['chats', 't1'])).toBeNull()
    expect(await pageAt(brain, ['chats', 't1', 'offer'])).toBeNull()
    // getPage still returns a soft-deleted page, marked deleted.
    expect((await store.getPage({ id: unkeyed.id, read: 'all' }))?.deletedAt).toBeInstanceOf(Date)
    expect(await pageAt(brain, ['chats'])).not.toBeNull()
  })

  it('leaves other chats alone', async () => {
    const brain = tempKnowledge()
    await brain.upsertPage({ scope: SCOPE, path: chatPath('t1'), name: 'Chat 1', body: 'a' })
    await brain.upsertPage({ scope: SCOPE, path: chatPath('t2'), name: 'Chat 2', body: 'b' })
    await removeChatTakeaways(brain, USER, 't1')
    expect(await pageAt(brain, ['chats', 't2'])).not.toBeNull()
  })
})
