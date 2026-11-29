import type { StorageThreadType } from '@mastra/core/memory'
import { mastra } from '../../../../mastra'

// Registry key from src/mastra/index.ts.
const AGENT_ID = 'assistantAgent'
const TITLE_MAX_LENGTH = 60
const DEFAULT_TITLE = 'New chat'

export type ThreadSummary = {
  id: string
  title: string
  updatedAt: number
}

/** Trim, collapse whitespace, cap at 60 characters; 'New chat' when nothing is left. */
export function titleFrom(text: string): string {
  const collapsed = text.replace(/\s+/g, ' ').trim()
  if (collapsed === '') return DEFAULT_TITLE
  return collapsed.slice(0, TITLE_MAX_LENGTH).trim()
}

export function isOwnedBy(thread: StorageThreadType | null, userId: string): boolean {
  return thread !== null && thread.resourceId === userId
}

export function toThreadSummary(thread: StorageThreadType): ThreadSummary {
  return {
    id: thread.id,
    title: thread.title?.trim() || DEFAULT_TITLE,
    updatedAt: new Date(thread.updatedAt).getTime(),
  }
}

export async function getChatMemory() {
  return mastra.getAgentById(AGENT_ID).getMemory()
}

/** The thread when it exists and belongs to the user; null otherwise (callers answer 404). */
export async function loadOwnedThread(
  userId: string,
  threadId: string,
): Promise<StorageThreadType | null> {
  const memory = await getChatMemory()
  const thread = (await memory?.getThreadById({ threadId })) ?? null
  return isOwnedBy(thread, userId) ? thread : null
}
