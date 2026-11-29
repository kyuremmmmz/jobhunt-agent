import { Agent } from '@mastra/core/agent'
import { MODEL_PROVIDERS } from '../../../shared/config/modelProviders'
import type { ModelProvider } from '../../../shared/model/modelKey'

const AUTH_REJECTED_STATUSES = [401, 403]
const BAD_REQUEST_STATUS = 400
const GOOGLE_INVALID_KEY_REASON = 'API_KEY_INVALID'
const MAX_CAUSE_DEPTH = 5

type ErrorLike = {
  statusCode?: unknown
  status?: unknown
  responseBody?: unknown
  message?: unknown
  cause?: unknown
  lastError?: unknown
}

function statusOf(error: ErrorLike): number | undefined {
  if (typeof error.statusCode === 'number') return error.statusCode
  if (typeof error.status === 'number') return error.status
  return undefined
}

function mentionsInvalidKey(error: ErrorLike): boolean {
  const { responseBody, message } = error
  return [responseBody, message].some(
    (text) => typeof text === 'string' && text.includes(GOOGLE_INVALID_KEY_REASON),
  )
}

/** Walks error -> cause / lastError and reports whether the provider rejected the key. */
function isKeyRejection(error: unknown): boolean {
  let current: unknown = error
  let status: number | undefined
  let invalidKeyReason = false
  for (let depth = 0; depth < MAX_CAUSE_DEPTH; depth += 1) {
    if (typeof current !== 'object' || current === null) break
    const node = current as ErrorLike
    status ??= statusOf(node)
    invalidKeyReason ||= mentionsInvalidKey(node)
    current = node.cause ?? node.lastError
  }
  if (status !== undefined && AUTH_REJECTED_STATUSES.includes(status)) return true
  // Google answers a bad key with 400 + API_KEY_INVALID instead of 401/403.
  return status === BAD_REQUEST_STATUS && invalidKeyReason
}

/**
 * Checks a key with one tiny call to the provider's chat model.
 * false = the provider rejected the key (401/403). Anything else is rethrown.
 */
export async function verifyModelKey(
  provider: ModelProvider,
  apiKey: string,
): Promise<boolean> {
  const agent = new Agent({
    id: 'model-key-check',
    name: 'Model key check',
    instructions: 'Reply with OK.',
    model: { id: MODEL_PROVIDERS[provider].chatModel, apiKey },
  })
  try {
    await agent.generate('ping', {
      modelSettings: { maxOutputTokens: 16, maxRetries: 0 },
    })
    return true
  } catch (error) {
    if (isKeyRejection(error)) return false
    throw error
  }
}
