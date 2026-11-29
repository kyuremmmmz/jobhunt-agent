import type { Knowledge } from '@mastra/core/knowledge'
import { chatPath, userScope } from '../../../../mastra/knowledge'

type KnowledgeStore = Awaited<ReturnType<Knowledge['getStorage']>>

type PageLocation = {
  scope: string
  /** Key path inside the scope; null for a page without a key, which removePage can't address. */
  path: string | null
}

// removePage's message for a page that still has children (Knowledge class reference).
const HAS_CHILDREN_MESSAGE = 'has child pages'

const CHILD_PAGE_BATCH = 100

function hasChildPages(error: unknown): boolean {
  return error instanceof Error && error.message.includes(HAS_CHILDREN_MESSAGE)
}

async function childPagesOf(store: KnowledgeStore, parentId: string) {
  const pages = []
  let cursor: string | undefined
  do {
    const batch = await store.listChildPages({ parentId, read: 'all', cursor, limit: CHILD_PAGE_BATCH })
    pages.push(...batch.pages)
    cursor = batch.nextCursor
  } while (cursor)
  return pages
}

async function removeOne(brain: Knowledge, store: KnowledgeStore, pageId: string, location: PageLocation): Promise<void> {
  if (location.path) {
    await brain.removePage({ scope: location.scope, path: location.path })
    return
  }
  // No key path: delete through the store, with the version as it is after its children went.
  const page = await store.getPage({ id: pageId, read: 'all' })
  if (page) await store.deletePage({ id: page.id, expectedVersion: page.version, deletedBy: 'host' })
}

/** Removes every page under `parentId`, deepest first. */
async function removeChildPages(
  brain: Knowledge,
  store: KnowledgeStore,
  parentId: string,
  parent: PageLocation,
): Promise<void> {
  for (const child of await childPagesOf(store, parentId)) {
    const path = parent.path && child.key ? `${parent.path}/${child.key}` : null
    const location: PageLocation = { scope: parent.scope, path }
    await removeChildPages(brain, store, child.id, location)
    await removeOne(brain, store, child.id, location)
  }
}

async function removeChildPagesAt(brain: Knowledge, scope: string, path: string): Promise<void> {
  const store = await brain.getStorage()
  const [scopePage] = await store.getScopesByAddress([scope])
  if (!scopePage) return
  const page = await store.getPageByPath({ scopeId: scopePage.id, path: path.split('/'), read: 'all' })
  if (page) await removeChildPages(brain, store, page.id, { scope, path })
}

/**
 * Removes the chat's takeaway page (`chats/<threadId>` in the user's scope), child pages included,
 * so the chat stays deletable. A missing page is fine; any other failure throws.
 */
export async function removeChatTakeaways(brain: Knowledge, userId: string, threadId: string): Promise<void> {
  const scope = userScope(userId)
  const path = chatPath(threadId)
  try {
    await brain.removePage({ scope, path })
    return
  } catch (error) {
    if (!hasChildPages(error)) throw error
  }
  await removeChildPagesAt(brain, scope, path)
  await brain.removePage({ scope, path })
}
