import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildPdf } from './buildPdf'
import { RESUME_TEXT_MAX_CHARS, extractResumeText } from './extractResumeText'

const PDF_TYPE = 'application/pdf'
const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

function fixture(name: string): Uint8Array {
  return new Uint8Array(readFileSync(join(__dirname, '__fixtures__', name)))
}

describe('extractResumeText', () => {
  it('reads the text of a PDF', async () => {
    const bytes = buildPdf(['Grace Hopper', 'Compiler pioneer'])
    const result = await extractResumeText(bytes, PDF_TYPE)
    expect(result.status).toBe('ready')
    if (result.status === 'ready') {
      expect(result.text).toContain('Grace Hopper')
      expect(result.text).toContain('Compiler pioneer')
    }
  })

  it('reads the text of a DOCX', async () => {
    const result = await extractResumeText(fixture('resume.docx'), DOCX_TYPE)
    expect(result.status).toBe('ready')
    if (result.status === 'ready') {
      expect(result.text).toContain('Ada Lovelace')
      expect(result.text).toContain('Analytical Engine programmer')
    }
  })

  it('treats a legacy .doc as unreadable', async () => {
    const result = await extractResumeText(fixture('resume.docx'), 'application/msword')
    expect(result).toEqual({ status: 'unreadable' })
  })

  it('treats a PDF with no text as unreadable', async () => {
    const result = await extractResumeText(buildPdf([]), PDF_TYPE)
    expect(result).toEqual({ status: 'unreadable' })
  })

  it('treats a broken file as unreadable', async () => {
    const result = await extractResumeText(new Uint8Array([1, 2, 3]), PDF_TYPE)
    expect(result).toEqual({ status: 'unreadable' })
  })

  it('caps long text at the limit', async () => {
    const lines = Array.from({ length: 100 }, (_, index) => `Line ${index} ${'x'.repeat(300)}`)
    const result = await extractResumeText(buildPdf(lines), PDF_TYPE)
    expect(result.status).toBe('ready')
    if (result.status === 'ready') {
      expect(result.text.length).toBe(RESUME_TEXT_MAX_CHARS)
    }
  })
})
