import type { StorageThreadType } from '@mastra/core/memory'
import { mastra } from '../../../../mastra'
import { approvalKey, type ApprovalTarget } from './approvals'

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

/**
 * True when every approval target is a tool call suspended on this user's thread. The run id comes
 * from the client, and Mastra's resume takes the thread from our options, not from the run, so a
 * run from another thread must be refused before streaming.
 */
export async function isSuspendedOnThread(
  targets: ApprovalTarget[],
  threadId: string,
  userId: string,
): Promise<boolean> {
  const { runs } = await mastra.getAgentById(AGENT_ID).listSuspendedRuns({ threadId, resourceId: userId })
  const suspendedKeys = new Set(
    runs.flatMap((run) =>
      run.toolCalls.map((toolCall) => approvalKey({ runId: run.runId, toolCallId: toolCall.toolCallId ?? '' })),
    ),
  )
  return targets.every((target) => suspendedKeys.has(approvalKey(target)))
}
