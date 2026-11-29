import type { Knowledge } from '@mastra/core/knowledge'
import { RESUME_DESCRIPTION, RESUME_PAGE_NAME, RESUME_PATH, userScope } from '../../../../mastra/knowledge'
import type { ResumePage, SyncResumeDeps } from './syncResume'

type ResumePageStore = Pick<SyncResumeDeps, 'readPage' | 'writePage'>

// The page's description ends with the file it was copied from, e.g. "(file version 2026-11-29T16:25:55.580Z)".
const FILE_VERSION_PATTERN = /\(file version ([^)]+)\)$/

/** The config description, plus the file version when the page holds a file's text. */
export function resumeDescription(fileVersion: string): string {
  return fileVersion ? `${RESUME_DESCRIPTION} (file version ${fileVersion})` : RESUME_DESCRIPTION
}

/** The file version a description records; '' when it has none. */
export function fileVersionOf(description: string | undefined): string {
  return description?.match(FILE_VERSION_PATTERN)?.[1] ?? ''
}

/** Reads and writes the user's resume page (body + file version) in this Knowledge. */
export function createResumePageStore(brain: Knowledge): ResumePageStore {
  async function readPage(userId: string): Promise<ResumePage> {
    const store = await brain.getStorage()
    const [scope] = await store.getScopesByAddress([userScope(userId)])
    if (!scope) return { body: '', fileVersion: '' }
    const page = await store.getPageByPath({ scopeId: scope.id, path: [RESUME_PATH], read: 'all' })
    return {
      body: page?.body ?? '',
      fileVersion: fileVersionOf(page?.description),
    }
  }

  async function writePage(userId: string, page: ResumePage): Promise<void> {
    await brain.upsertPage({
      scope: userScope(userId),
      path: RESUME_PATH,
      name: RESUME_PAGE_NAME,
      description: resumeDescription(page.fileVersion),
      body: page.body,
    })
  }

  return { readPage, writePage }
}
