import { Agent } from '@mastra/core/agent'
import { MODEL_PROVIDERS } from '../../../shared/config/modelProviders'
import type { ModelProvider } from '../../../shared/model/modelKey'

const AUTH_REJECTED_STATUSES = [401, 403]
const MAX_CAUSE_DEPTH = 5

function statusOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined
  const { statusCode, status } = error as {
    statusCode?: unknown
    status?: unknown
  }
  if (typeof statusCode === 'number') return statusCode
  if (typeof status === 'number') return status
  return undefined
}

/** Walks error -> cause / lastError looking for a provider HTTP status. */
function findStatus(error: unknown): number | undefined {
  let current: unknown = error
  for (let depth = 0; depth < MAX_CAUSE_DEPTH; depth += 1) {
    const status = statusOf(current)
    if (status !== undefined) return status
    if (typeof current !== 'object' || current === null) return undefined
    const { cause, lastError } = current as { cause?: unknown; lastError?: unknown }
    current = cause ?? lastError
  }
  return undefined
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
      modelSettings: { maxOutputTokens: 1, maxRetries: 0 },
    })
    return true
  } catch (error) {
    const status = findStatus(error)
    if (status !== undefined && AUTH_REJECTED_STATUSES.includes(status)) {
      return false
    }
    throw error
  }
}
