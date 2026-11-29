import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { LibSQLStore } from '@mastra/libsql'
import { describe, expect, it } from 'vitest'
import { createKnowledge, RESUME_DESCRIPTION, RESUME_PATH, userScope } from '../../../../mastra/knowledge'
import { createResumePageStore, fileVersionOf, resumeDescription } from './resumePage'

const USER = 'user_2abc'
const VERSION = '2026-11-29T16:25:55.580Z'

function tempKnowledge() {
  const dir = mkdtempSync(join(tmpdir(), 'resume-page-'))
  return createKnowledge(new LibSQLStore({ id: 'resume-page-test', url: `file:${join(dir, 'brain.db')}` }))
}

describe('resume page file version', () => {
  it('round-trips through the description', () => {
    expect(fileVersionOf(resumeDescription(VERSION))).toBe(VERSION)
  })

  it('keeps the plain description when there is no file', () => {
    expect(resumeDescription('')).toBe(RESUME_DESCRIPTION)
    expect(fileVersionOf(RESUME_DESCRIPTION)).toBe('')
    expect(fileVersionOf(undefined)).toBe('')
  })
})

describe('createResumePageStore', () => {
  it('reads an empty page before anything is written', async () => {
    const pages = createResumePageStore(tempKnowledge())
    expect(await pages.readPage(USER)).toEqual({ body: '', fileVersion: '' })
  })

  it('stores the body and the file version on the resume page', async () => {
    const brain = tempKnowledge()
    const pages = createResumePageStore(brain)
    await pages.writePage(USER, { body: '# Ada', fileVersion: VERSION })

    expect(await pages.readPage(USER)).toEqual({ body: '# Ada', fileVersion: VERSION })
    const store = await brain.getStorage()
    const [scope] = await store.getScopesByAddress([userScope(USER)])
    const page = await store.getPageByPath({ scopeId: scope.id, path: [RESUME_PATH], read: 'all' })
    expect(page?.description).toContain(RESUME_DESCRIPTION)
  })

  it('clears the version when the page is emptied', async () => {
    const pages = createResumePageStore(tempKnowledge())
    await pages.writePage(USER, { body: '# Ada', fileVersion: VERSION })
    await pages.writePage(USER, { body: '', fileVersion: '' })
    expect(await pages.readPage(USER)).toEqual({ body: '', fileVersion: '' })
  })
})
