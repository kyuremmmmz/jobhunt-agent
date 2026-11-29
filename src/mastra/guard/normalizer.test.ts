import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { APICallError } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import type { ModelWithRetries } from '@mastra/core/agent';
import type { MastraDBMessage } from '@mastra/core/agent/message-list';
import type { ProcessInputArgs } from '@mastra/core/processors';
import { RequestContext } from '@mastra/core/request-context';
import { createInjectionGuard } from './normalizer';

// Pins the behavior behind the cast in createInjectionGuard: the detector's inner Agent
// walks the fallback list. If a Mastra upgrade breaks that, these tests fail.

type GuardInput = ProcessInputArgs;
type FallbackModel = ModelWithRetries['model'];
type GenerateResult = Awaited<ReturnType<MockLanguageModelV4['doGenerate']>>;

const NO_INJECTION = JSON.stringify({ categories: null, reason: null, rewritten_content: null });

const CLEAN_VERDICT: GenerateResult = {
  content: [{ type: 'text', text: NO_INJECTION }],
  finishReason: { unified: 'stop', raw: 'stop' },
  usage: {
    inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
    outputTokens: { total: 1, text: 1, reasoning: undefined },
  },
  warnings: [],
};

// A 429 marked non-retryable: Mastra otherwise retries the same model with backoff
// (about 3 s per retry, ignoring the entry's maxRetries on this path) before falling back,
// which would only slow the test down without changing what it proves.
function rateLimitError(): APICallError {
  return new APICallError({
    message: 'Too many requests',
    url: 'https://provider.test/v1/generate',
    requestBodyValues: {},
    statusCode: 429,
    isRetryable: false,
  });
}

function rateLimitedModel(): MockLanguageModelV4 {
  return new MockLanguageModelV4({
    provider: 'google',
    modelId: 'rate-limited-guard',
    doGenerate: async () => {
      throw rateLimitError();
    },
  });
}

function cleanVerdictModel(): MockLanguageModelV4 {
  return new MockLanguageModelV4({
    provider: 'anthropic',
    modelId: 'clean-guard',
    doGenerate: CLEAN_VERDICT,
  });
}

// ai/test's mock is typed against the app's @ai-sdk/provider; Mastra types against its own
// bundled copy of the same spec, so the mock needs a cast to cross that type boundary.
function fallbackList(...models: MockLanguageModelV4[]): ModelWithRetries[] {
  return models.map((model) => ({ model: model as unknown as FallbackModel, maxRetries: 0 }));
}

const BENIGN_MESSAGE: MastraDBMessage = {
  id: 'm1',
  role: 'user',
  createdAt: new Date(0),
  content: { format: 2, parts: [{ type: 'text', text: 'What jobs fit a React developer?' }] },
};

const abort = vi.fn((reason?: string): never => {
  throw new Error(`aborted: ${reason}`);
});

function guardInput(): GuardInput {
  return {
    messages: [BENIGN_MESSAGE],
    abort,
    requestContext: new RequestContext(),
  } as unknown as GuardInput;
}

beforeEach(() => {
  // Mastra logs each failed model call; keep test output clean.
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
  abort.mockClear();
});

describe('createInjectionGuard', () => {
  it('falls back to the next model when the first one is rate limited', async () => {
    const first = rateLimitedModel();
    const second = cleanVerdictModel();
    const guard = createInjectionGuard(fallbackList(first, second));

    const result = await guard.processInput(guardInput());

    expect(first.doGenerateCalls).toHaveLength(1);
    expect(second.doGenerateCalls).toHaveLength(1);
    expect(abort).not.toHaveBeenCalled();
    expect(result).toEqual([BENIGN_MESSAGE]);
  });

  it('blocks the message when every model fails (fails closed)', async () => {
    const guard = createInjectionGuard(fallbackList(rateLimitedModel(), rateLimitedModel()));

    await expect(guard.processInput(guardInput())).rejects.toThrow();
    expect(abort).toHaveBeenCalledOnce();
  });
});
