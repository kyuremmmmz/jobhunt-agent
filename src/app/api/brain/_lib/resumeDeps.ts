import { mastra } from '../../../../mastra'
import { knowledge, RESUME_PATH, userScope } from '../../../../mastra/knowledge'
import { api, createConvexHttpClient } from '../../../../shared/api/convex'
import type { ResumeFileInfo, SyncResumeDeps } from './syncResume'

type GetToken = () => Promise<string | null>

// Importing the Mastra instance registers `knowledge` on it, which gives it the storage.
void mastra

const RESUME_PAGE_NAME = 'Resume'

async function readPageBody(userId: string): Promise<string> {
  const store = await knowledge.getStorage()
  const [scope] = await store.getScopesByAddress([userScope(userId)])
  if (!scope) return ''
  const page = await store.getPageByPath({ scopeId: scope.id, path: [RESUME_PATH], read: 'all' })
  return page?.body ?? ''
}

async function writePageBody(userId: string, body: string): Promise<void> {
  await knowledge.upsertPage({ scope: userScope(userId), path: RESUME_PATH, name: RESUME_PAGE_NAME, body })
}

async function fetchBytes(url: string): Promise<Uint8Array> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Resume download failed (${response.status})`)
  return new Uint8Array(await response.arrayBuffer())
}

/** The real storage, Convex and network behind SyncResumeDeps, for one signed-in request. */
export function createResumeDeps(getToken: GetToken): SyncResumeDeps {
  async function getResumeFile(): Promise<ResumeFileInfo | null> {
    const token = await getToken()
    if (!token) throw new Error('No Convex token')
    const result = await createConvexHttpClient(token).query(api.settings.queries.resumeFileUrl, {})
    if (result.ok) return result.data
    if (result.error === 'NOT_FOUND') return null
    throw new Error(`Resume lookup failed (${result.error})`)
  }
  return { readPageBody, writePageBody, getResumeFile, fetchBytes }
}
