import { Agent } from '@mastra/core/agent'
import { MODEL_PROVIDERS } from '../../../shared/config/modelProviders'
import type { ModelProvider } from '../../../shared/model/modelKey'
import { toChatErrorCode } from '../../../mastra/models/chatErrorCode'

/**
 * Checks a key with one tiny call to the provider's chat model.
 * false = the provider rejected the key (401/403, or Google's 400 API_KEY_INVALID).
 * Anything else is rethrown.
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
    if (toChatErrorCode(error) === 'MODEL_KEY_REJECTED') return false
    throw error
  }
}
