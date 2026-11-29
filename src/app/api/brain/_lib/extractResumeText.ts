import mammoth from 'mammoth'
import { extractText, getDocumentProxy } from 'unpdf'

export type ResumeTextResult = { status: 'ready'; text: string } | { status: 'unreadable' }

/** About two pages; the pinned page budget is sized for this. */
export const RESUME_TEXT_MAX_CHARS = 12_000

const PDF_TYPE = 'application/pdf'
const DOCX_TYPE = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'

const UNREADABLE: ResumeTextResult = { status: 'unreadable' }

/** Whether the file type is one we can read text from (check before downloading). */
export function isReadableResumeType(contentType: string): boolean {
  return contentType === PDF_TYPE || contentType === DOCX_TYPE
}

async function readPdf(bytes: Uint8Array): Promise<string> {
  const pdf = await getDocumentProxy(bytes)
  const { text } = await extractText(pdf, { mergePages: true })
  return text
}

async function readDocx(bytes: Uint8Array): Promise<string> {
  const { value } = await mammoth.extractRawText({ buffer: Buffer.from(bytes) })
  return value
}

async function readText(bytes: Uint8Array, contentType: string): Promise<string | null> {
  if (contentType === PDF_TYPE) return readPdf(bytes)
  if (contentType === DOCX_TYPE) return readDocx(bytes)
  return null
}

/** Plain text of a PDF or DOCX resume, trimmed and capped. Anything else, or no text, is unreadable. */
export async function extractResumeText(bytes: Uint8Array, contentType: string): Promise<ResumeTextResult> {
  try {
    const raw = await readText(bytes, contentType)
    const text = raw?.trim().slice(0, RESUME_TEXT_MAX_CHARS).trim()
    return text ? { status: 'ready', text } : UNREADABLE
  } catch {
    return UNREADABLE
  }
}
