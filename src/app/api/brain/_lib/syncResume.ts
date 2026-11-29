import { extractResumeText, isReadableResumeType } from './extractResumeText'

export type BrainResumeStatus = 'ready' | 'missing' | 'unreadable'

export type ResumeFileInfo = {
  url: string
  fileName: string
  contentType: string
  /** When the file was set in Convex; a page copied from it records this as its fileVersion. */
  updatedAt: string
}

/** The assistant's copy of the resume. */
export type ResumePage = {
  /** '' when the page is empty or does not exist yet. */
  body: string
  /** `updatedAt` of the file the body was copied from; '' when none (empty, or written before versions). */
  fileVersion: string
}

export type SyncResumeDeps = {
  readPage: (userId: string) => Promise<ResumePage>
  writePage: (userId: string, page: ResumePage) => Promise<void>
  /** The user's resume file in Convex, or null when there is none. */
  getResumeFile: () => Promise<ResumeFileInfo | null>
  fetchBytes: (url: string) => Promise<Uint8Array>
}

const ENSURE_TIMEOUT_MS = 5000

const EMPTY_PAGE: ResumePage = { body: '', fileVersion: '' }

function isEmptyPage(page: ResumePage): boolean {
  return page.body === '' && page.fileVersion === ''
}

/** The file's text, or null when its type or content can't be read. Unsupported types are never downloaded. */
async function readFileText(deps: SyncResumeDeps, file: ResumeFileInfo): Promise<string | null> {
  if (!isReadableResumeType(file.contentType)) return null
  const bytes = await deps.fetchBytes(file.url)
  const result = await extractResumeText(bytes, file.contentType)
  return result.status === 'ready' ? result.text : null
}

/**
 * Copies the file's text into the page, tagged with the file's version (an unreadable file leaves
 * the body empty). With an aborted `signal` nothing is written: the caller has stopped waiting.
 */
async function copyFile(
  deps: SyncResumeDeps,
  userId: string,
  file: ResumeFileInfo,
  signal?: AbortSignal,
): Promise<BrainResumeStatus> {
  const text = await readFileText(deps, file)
  const status: BrainResumeStatus = text ? 'ready' : 'unreadable'
  if (signal?.aborted) return status
  await deps.writePage(userId, { body: text ?? '', fileVersion: file.updatedAt })
  return status
}

/** After an upload or a failed sync: copies the current file into the page, or empties it when there is none. */
export async function refreshResume(deps: SyncResumeDeps, userId: string): Promise<BrainResumeStatus> {
  const file = await deps.getResumeFile()
  if (!file) {
    await deps.writePage(userId, EMPTY_PAGE)
    return 'missing'
  }
  return copyFile(deps, userId, file)
}

/**
 * Settings status: always checks the file, so a removed or replaced resume never stays in the
 * page. No file empties the page; a page from another upload is copied again; otherwise no download.
 */
export async function syncResume(deps: SyncResumeDeps, userId: string): Promise<BrainResumeStatus> {
  const [file, page] = await Promise.all([deps.getResumeFile(), deps.readPage(userId)])
  if (!file) {
    if (!isEmptyPage(page)) await deps.writePage(userId, EMPTY_PAGE)
    return 'missing'
  }
  if (page.fileVersion !== file.updatedAt) return copyFile(deps, userId, file)
  return page.body.trim() !== '' ? 'ready' : 'unreadable'
}

/** Chat path, kept cheap: a page with a body needs no Convex call; an empty one gets the file's text. */
async function fillEmptyPage(deps: SyncResumeDeps, userId: string, signal: AbortSignal): Promise<void> {
  const page = await deps.readPage(userId)
  if (page.body.trim() !== '') return
  const file = await deps.getResumeFile()
  if (!file) return
  await copyFile(deps, userId, file, signal)
}

/**
 * Best effort before a chat turn: never throws, gives up after timeoutMs, logs failures. A copy
 * that finishes after the timeout is dropped, so a late write can't bring back a removed resume.
 */
export async function ensureResume(
  deps: SyncResumeDeps,
  userId: string,
  timeoutMs: number = ENSURE_TIMEOUT_MS,
): Promise<void> {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<'timeout'>((resolve) => {
    timer = setTimeout(() => {
      controller.abort()
      resolve('timeout')
    }, timeoutMs)
  })
  const fill = fillEmptyPage(deps, userId, controller.signal)
  // A failure after the timeout must not surface as an unhandled rejection.
  fill.catch(() => {})
  try {
    const outcome = await Promise.race([fill, timeout])
    if (outcome === 'timeout') console.error('ensureResume timed out', { timeoutMs })
  } catch (error) {
    console.error('ensureResume failed', { reason: error instanceof Error ? error.name : 'unknown' })
  } finally {
    clearTimeout(timer)
  }
}
