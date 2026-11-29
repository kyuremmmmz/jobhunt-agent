import { extractResumeText } from './extractResumeText'

export type BrainResumeStatus = 'ready' | 'missing' | 'unreadable'

export type ResumeFileInfo = {
  url: string
  fileName: string
  contentType: string
}

export type SyncResumeDeps = {
  /** Body of the user's resume page; '' when the page is empty or does not exist yet. */
  readPageBody: (userId: string) => Promise<string>
  writePageBody: (userId: string, body: string) => Promise<void>
  /** The user's resume file in Convex, or null when there is none. */
  getResumeFile: () => Promise<ResumeFileInfo | null>
  fetchBytes: (url: string) => Promise<Uint8Array>
}

const ENSURE_TIMEOUT_MS = 5000

/** Copies the current resume file's text into the page (an unreadable file empties it). */
export async function refreshResume(deps: SyncResumeDeps, userId: string): Promise<BrainResumeStatus> {
  const file = await deps.getResumeFile()
  if (!file) return 'missing'
  const bytes = await deps.fetchBytes(file.url)
  const result = await extractResumeText(bytes, file.contentType)
  if (result.status === 'unreadable') {
    await deps.writePageBody(userId, '')
    return 'unreadable'
  }
  await deps.writePageBody(userId, result.text)
  return 'ready'
}

/** A page with text is ready (no fetch); otherwise copy the file's text into it. */
export async function syncResume(deps: SyncResumeDeps, userId: string): Promise<BrainResumeStatus> {
  const body = await deps.readPageBody(userId)
  if (body.trim() !== '') return 'ready'
  return refreshResume(deps, userId)
}

/** Best effort before a chat turn: never throws, gives up after timeoutMs, logs failures. */
export async function ensureResume(
  deps: SyncResumeDeps,
  userId: string,
  timeoutMs: number = ENSURE_TIMEOUT_MS,
): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<'timeout'>((resolve) => {
    timer = setTimeout(() => resolve('timeout'), timeoutMs)
  })
  try {
    const outcome = await Promise.race([syncResume(deps, userId), timeout])
    if (outcome === 'timeout') console.error('ensureResume timed out', { timeoutMs })
  } catch (error) {
    console.error('ensureResume failed', { reason: error instanceof Error ? error.name : 'unknown' })
  } finally {
    clearTimeout(timer)
  }
}
