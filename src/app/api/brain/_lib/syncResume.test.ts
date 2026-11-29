import { describe, expect, it, vi } from 'vitest'
import { buildPdf } from './buildPdf'
import {
  ensureResume,
  refreshResume,
  syncResume,
  type ResumeFileInfo,
  type ResumePage,
  type SyncResumeDeps,
} from './syncResume'

const USER = 'user_1'
const FILE: ResumeFileInfo = {
  url: 'https://files.test/resume',
  fileName: 'cv.pdf',
  contentType: 'application/pdf',
  updatedAt: '2026-11-29T10:00:00.000Z',
}
const EMPTY_PAGE: ResumePage = { body: '', fileVersion: '' }
const CURRENT_PAGE: ResumePage = { body: 'Existing text', fileVersion: FILE.updatedAt }

function makeDeps(overrides: Partial<SyncResumeDeps> = {}): SyncResumeDeps {
  return {
    readPage: vi.fn(async () => EMPTY_PAGE),
    writePage: vi.fn(async () => {}),
    getResumeFile: vi.fn(async () => FILE),
    fetchBytes: vi.fn(async () => buildPdf(['Grace Hopper'])),
    ...overrides,
  }
}

function waitForPendingWork(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 20))
}

describe('syncResume (Settings status)', () => {
  it('returns ready without downloading when the page came from the current file', async () => {
    const deps = makeDeps({ readPage: vi.fn(async () => CURRENT_PAGE) })
    expect(await syncResume(deps, USER)).toBe('ready')
    expect(deps.fetchBytes).not.toHaveBeenCalled()
    expect(deps.writePage).not.toHaveBeenCalled()
  })

  it('empties a page with text when Convex has no resume any more, and says missing', async () => {
    const deps = makeDeps({
      readPage: vi.fn(async () => CURRENT_PAGE),
      getResumeFile: vi.fn(async () => null),
    })
    expect(await syncResume(deps, USER)).toBe('missing')
    expect(deps.writePage).toHaveBeenCalledWith(USER, EMPTY_PAGE)
    expect(deps.fetchBytes).not.toHaveBeenCalled()
  })

  it('writes nothing when there is no resume and the page is already empty', async () => {
    const deps = makeDeps({ getResumeFile: vi.fn(async () => null) })
    expect(await syncResume(deps, USER)).toBe('missing')
    expect(deps.writePage).not.toHaveBeenCalled()
  })

  it('re-reads the file when the page came from another upload', async () => {
    const stale: ResumePage = { body: 'Old resume', fileVersion: '2026-01-01T00:00:00.000Z' }
    const deps = makeDeps({ readPage: vi.fn(async () => stale) })
    expect(await syncResume(deps, USER)).toBe('ready')
    expect(deps.fetchBytes).toHaveBeenCalledWith(FILE.url)
    expect(deps.writePage).toHaveBeenCalledWith(USER, {
      body: expect.stringContaining('Grace Hopper'),
      fileVersion: FILE.updatedAt,
    })
  })

  it('re-reads a page written before file versions were recorded', async () => {
    const deps = makeDeps({ readPage: vi.fn(async () => ({ body: 'Old resume', fileVersion: '' })) })
    expect(await syncResume(deps, USER)).toBe('ready')
    expect(deps.fetchBytes).toHaveBeenCalledOnce()
  })

  it('copies the file text into an empty page', async () => {
    const deps = makeDeps()
    expect(await syncResume(deps, USER)).toBe('ready')
    expect(deps.writePage).toHaveBeenCalledWith(USER, {
      body: expect.stringContaining('Grace Hopper'),
      fileVersion: FILE.updatedAt,
    })
  })

  it('reports unreadable for an empty page that came from the current file, without downloading again', async () => {
    const deps = makeDeps({ readPage: vi.fn(async () => ({ body: '', fileVersion: FILE.updatedAt })) })
    expect(await syncResume(deps, USER)).toBe('unreadable')
    expect(deps.fetchBytes).not.toHaveBeenCalled()
  })

  it('reports unreadable for an unsupported type without downloading it', async () => {
    const deps = makeDeps({ getResumeFile: vi.fn(async () => ({ ...FILE, contentType: 'application/msword' })) })
    expect(await syncResume(deps, USER)).toBe('unreadable')
    expect(deps.fetchBytes).not.toHaveBeenCalled()
    expect(deps.writePage).toHaveBeenCalledWith(USER, { body: '', fileVersion: FILE.updatedAt })
  })
})

describe('refreshResume (after an upload)', () => {
  it('replaces the page with the current file text', async () => {
    const deps = makeDeps({ readPage: vi.fn(async () => CURRENT_PAGE) })
    expect(await refreshResume(deps, USER)).toBe('ready')
    expect(deps.writePage).toHaveBeenCalledWith(USER, {
      body: expect.stringContaining('Grace Hopper'),
      fileVersion: FILE.updatedAt,
    })
  })

  it('empties the page when Convex has no resume', async () => {
    const deps = makeDeps({ getResumeFile: vi.fn(async () => null) })
    expect(await refreshResume(deps, USER)).toBe('missing')
    expect(deps.writePage).toHaveBeenCalledWith(USER, EMPTY_PAGE)
    expect(deps.fetchBytes).not.toHaveBeenCalled()
  })

  it('checks the type before downloading', async () => {
    const deps = makeDeps({ getResumeFile: vi.fn(async () => ({ ...FILE, contentType: 'application/msword' })) })
    expect(await refreshResume(deps, USER)).toBe('unreadable')
    expect(deps.fetchBytes).not.toHaveBeenCalled()
  })
})

describe('ensureResume (before a chat turn)', () => {
  it('does not look up the file when the page already has a body', async () => {
    const deps = makeDeps({ readPage: vi.fn(async () => ({ body: 'Text', fileVersion: '' })) })
    await ensureResume(deps, USER)
    expect(deps.getResumeFile).not.toHaveBeenCalled()
    expect(deps.writePage).not.toHaveBeenCalled()
  })

  it('copies the file into an empty page', async () => {
    const deps = makeDeps()
    await ensureResume(deps, USER)
    expect(deps.writePage).toHaveBeenCalledWith(USER, {
      body: expect.stringContaining('Grace Hopper'),
      fileVersion: FILE.updatedAt,
    })
  })

  it('resolves after the timeout when the fetch hangs', async () => {
    const deps = makeDeps({ fetchBytes: vi.fn(() => new Promise<Uint8Array>(() => {})) })
    const started = Date.now()
    await ensureResume(deps, USER, 50)
    expect(Date.now() - started).toBeLessThan(1000)
  })

  it('does not write when the download finishes after the timeout (the resume may be gone by then)', async () => {
    let finishDownload: (bytes: Uint8Array) => void = () => {}
    const deps = makeDeps({
      fetchBytes: vi.fn(() => new Promise<Uint8Array>((resolve) => { finishDownload = resolve })),
    })
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    await ensureResume(deps, USER, 20)
    finishDownload(buildPdf(['Grace Hopper']))
    await waitForPendingWork()
    expect(deps.writePage).not.toHaveBeenCalled()
    logged.mockRestore()
  })

  it('never throws when the sync fails', async () => {
    const deps = makeDeps({ readPage: vi.fn(async () => { throw new Error('storage down') }) })
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(ensureResume(deps, USER)).resolves.toBeUndefined()
    logged.mockRestore()
  })
})
