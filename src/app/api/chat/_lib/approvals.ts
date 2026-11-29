// @mastra/ai-sdk names an approval `${runId}::${toolCallId}` and splits it at the last separator.
const APPROVAL_ID_SEPARATOR = '::'

const ANSWERED_STATE = 'approval-responded'

/** One suspended tool call an approval response asks Mastra to resume. */
export type ApprovalTarget = {
  runId: string
  toolCallId: string
}

type ApprovalLike = {
  id?: unknown
}

type PartLike = {
  state?: unknown
  approval?: ApprovalLike
}

type MessageLike = {
  parts?: unknown
}

function targetOf(part: unknown): ApprovalTarget | null {
  if (typeof part !== 'object' || part === null) return null
  const { state, approval } = part as PartLike
  if (state !== ANSWERED_STATE || typeof approval?.id !== 'string') return null
  const separatorAt = approval.id.lastIndexOf(APPROVAL_ID_SEPARATOR)
  if (separatorAt === -1) return null
  const runId = approval.id.slice(0, separatorAt)
  const toolCallId = approval.id.slice(separatorAt + APPROVAL_ID_SEPARATOR.length)
  return runId && toolCallId ? { runId, toolCallId } : null
}

function partsOf(message: unknown): unknown[] {
  if (typeof message !== 'object' || message === null) return []
  const { parts } = message as MessageLike
  return Array.isArray(parts) ? parts : []
}

/**
 * Every answered approval in the request body. Wider than what @mastra/ai-sdk resumes (it reads
 * assistant tool parts only), so nothing it would resume escapes the ownership check.
 */
export function approvalTargetsOf(messages: unknown[]): ApprovalTarget[] {
  return messages
    .flatMap(partsOf)
    .map(targetOf)
    .filter((target): target is ApprovalTarget => target !== null)
}

/** The `${runId}::${toolCallId}` form, for comparing targets. */
export function approvalKey({ runId, toolCallId }: ApprovalTarget): string {
  return `${runId}${APPROVAL_ID_SEPARATOR}${toolCallId}`
}
