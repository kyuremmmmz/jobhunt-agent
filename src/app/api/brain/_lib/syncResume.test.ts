import { describe, expect, it, vi } from 'vitest'
import { buildPdf } from './buildPdf'
import { ensureResume, syncResume, type ResumeFileInfo, type SyncResumeDeps } from './syncResume'

const USER = 'user_1'
const FILE: ResumeFileInfo = { url: 'https://files.test/resume', fileName: 'cv.pdf', contentType: 'application/pdf' }

function makeDeps(overrides: Partial<SyncResumeDeps> = {}): SyncResumeDeps {
  return {
    readPageBody: vi.fn(async () => ''),
    writePageBody: vi.fn(async () => {}),
    getResumeFile: vi.fn(async () => FILE),
    fetchBytes: vi.fn(async () => buildPdf(['Grace Hopper'])),
    ...overrides,
  }
}

describe('syncResume', () => {
  it('returns ready without fetching when the page already has a body', async () => {
    const deps = makeDeps({ readPageBody: vi.fn(async () => 'Existing text') })
    expect(await syncResume(deps, USER)).toBe('ready')
    expect(deps.getResumeFile).not.toHaveBeenCalled()
    expect(deps.fetchBytes).not.toHaveBeenCalled()
    expect(deps.writePageBody).not.toHaveBeenCalled()
  })

  it('returns missing when Convex has no resume', async () => {
    const deps = makeDeps({ getResumeFile: vi.fn(async () => null) })
    expect(await syncResume(deps, USER)).toBe('missing')
    expect(deps.fetchBytes).not.toHaveBeenCalled()
  })

  it('copies the file text into the page', async () => {
    const deps = makeDeps()
    expect(await syncResume(deps, USER)).toBe('ready')
    expect(deps.fetchBytes).toHaveBeenCalledWith(FILE.url)
    expect(deps.writePageBody).toHaveBeenCalledWith(USER, expect.stringContaining('Grace Hopper'))
  })

  it('reports unreadable and leaves the page empty', async () => {
    const deps = makeDeps({ getResumeFile: vi.fn(async () => ({ ...FILE, contentType: 'application/msword' })) })
    expect(await syncResume(deps, USER)).toBe('unreadable')
    expect(deps.writePageBody).toHaveBeenCalledWith(USER, '')
  })
})

describe('ensureResume', () => {
  it('resolves after the timeout when the fetch hangs', async () => {
    const deps = makeDeps({ fetchBytes: vi.fn(() => new Promise<Uint8Array>(() => {})) })
    const started = Date.now()
    await ensureResume(deps, USER, 50)
    expect(Date.now() - started).toBeLessThan(1000)
  })

  it('never throws when the sync fails', async () => {
    const deps = makeDeps({ readPageBody: vi.fn(async () => { throw new Error('storage down') }) })
    await expect(ensureResume(deps, USER)).resolves.toBeUndefined()
  })
})
