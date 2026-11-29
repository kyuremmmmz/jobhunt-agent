import { TransformStream } from 'node:stream/web'
import type { ChunkType, DataChunkType, MastraStreamTransform } from '@mastra/core/stream'
import { MODEL_PROVIDERS } from '../../../../shared/config/modelProviders'
import { MODEL_SWITCH_PART } from '../../../../shared/config/chatStreamParts'
import type { ModelSwitchData } from '../../../../shared/model/chatStream'
import type { ModelProvider } from '../../../../shared/model/modelKey'

/**
 * `step-start` carries the provider of the model that actually served the step (Mastra emits it
 * only after the call started). Router models report `google`; AI SDK models report names like
 * `anthropic.messages`, so only the part before the first dot counts.
 */
function toModelProvider(stepProvider: string | undefined): ModelProvider | null {
  const name = stepProvider?.split('.')[0]
  if (!name || !Object.hasOwn(MODEL_PROVIDERS, name)) return null
  return name as ModelProvider
}

/** The note to show when a backup key's provider served a step instead of the primary's; else null. */
export function modelSwitchNote(
  primary: ModelProvider,
  stepProvider: string | undefined,
): ModelSwitchData | null {
  const serving = toModelProvider(stepProvider)
  if (serving === null || serving === primary) return null
  return {
    from: MODEL_PROVIDERS[primary].label,
    to: MODEL_PROVIDERS[serving].label,
  }
}

function toSwitchChunk(note: ModelSwitchData): ChunkType {
  const part: DataChunkType = { type: MODEL_SWITCH_PART, data: note }
  // ChunkType's data member marks Mastra-only fields as `never`; a bare data chunk is what the
  // ai-sdk converter passes through to the UI stream.
  return part as ChunkType
}

/**
 * `handleChatStream` experimentalTransform: adds one `data-model-switch` part per turn, right
 * after the first step a backup provider served. Every chunk passes through unchanged.
 * Mastra calls the factory once per stream, so each request starts fresh. Node's web-stream class,
 * because Mastra types the transform against `node:stream/web`.
 */
export function createModelSwitchTransform(primary: ModelProvider): MastraStreamTransform {
  return () => {
    let noted = false
    return new TransformStream<ChunkType, ChunkType>({
      transform(chunk, controller) {
        controller.enqueue(chunk)
        if (noted || chunk.type !== 'step-start') return
        const note = modelSwitchNote(primary, chunk.payload.provider)
        if (note === null) return
        noted = true
        controller.enqueue(toSwitchChunk(note))
      },
    })
  }
}
