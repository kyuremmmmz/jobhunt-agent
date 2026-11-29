import { ReadableStream } from 'node:stream/web'
import { describe, expect, it } from 'vitest'
import type { ChunkType } from '@mastra/core/stream'
import { createModelSwitchTransform, modelSwitchNote } from './modelSwitch'

function stepStart(provider: string | undefined): ChunkType {
  return {
    type: 'step-start',
    runId: 'run-1',
    from: 'AGENT',
    payload: { request: {}, provider, modelId: 'some-model' },
  } as ChunkType
}

function textDelta(text: string): ChunkType {
  return {
    type: 'text-delta',
    runId: 'run-1',
    from: 'AGENT',
    payload: { id: 't1', text },
  } as ChunkType
}

async function runThrough(chunks: ChunkType[]): Promise<ChunkType[]> {
  const transform = createModelSwitchTransform('google')()
  const source = new ReadableStream<ChunkType>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(chunk))
      controller.close()
    },
  })
  const out: ChunkType[] = []
  const reader = source.pipeThrough(transform).getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return out
    out.push(value)
  }
}

function switchParts(chunks: ChunkType[]): unknown[] {
  return chunks.filter((chunk) => chunk.type === 'data-model-switch')
}

describe('modelSwitchNote', () => {
  it('is null while the primary provider serves the step', () => {
    expect(modelSwitchNote('google', 'google')).toBeNull()
  })

  it('names both providers by label when a backup serves the step', () => {
    expect(modelSwitchNote('google', 'anthropic')).toEqual({
      from: 'Google Gemini',
      to: 'Anthropic Claude',
    })
  })

  it('reads AI SDK style provider names like anthropic.messages', () => {
    expect(modelSwitchNote('google', 'anthropic.messages')).toEqual({
      from: 'Google Gemini',
      to: 'Anthropic Claude',
    })
    expect(modelSwitchNote('google', 'google.generative-ai')).toBeNull()
  })

  it('is null for a missing or unknown provider', () => {
    expect(modelSwitchNote('google', undefined)).toBeNull()
    expect(modelSwitchNote('google', 'mistral')).toBeNull()
  })
})

describe('createModelSwitchTransform', () => {
  it('passes every chunk through and adds nothing when the primary serves', async () => {
    const chunks = [stepStart('google'), textDelta('hi')]
    const out = await runThrough(chunks)
    expect(out).toEqual(chunks)
  })

  it('adds one data-model-switch part right after the first step a backup serves', async () => {
    const out = await runThrough([stepStart('openai'), textDelta('hi'), stepStart('openai')])
    expect(out.map((chunk) => chunk.type)).toEqual([
      'step-start',
      'data-model-switch',
      'text-delta',
      'step-start',
    ])
    expect(switchParts(out)).toEqual([
      { type: 'data-model-switch', data: { from: 'Google Gemini', to: 'OpenAI' } },
    ])
  })

  it('starts fresh for each request', async () => {
    await runThrough([stepStart('openai')])
    const out = await runThrough([stepStart('openai')])
    expect(switchParts(out)).toHaveLength(1)
  })
})
