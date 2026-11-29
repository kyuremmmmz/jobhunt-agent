import { inspect } from 'node:util';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { APICallError } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import type { ModelWithRetries } from '@mastra/core/agent';
import type { MastraDBMessage } from '@mastra/core/agent/message-list';
import type { ProcessInputArgs } from '@mastra/core/processors';
import { RequestContext } from '@mastra/core/request-context';
import { createInjectionGuard } from './normalizer';

type GuardInput = ProcessInputArgs;
type FallbackModel = ModelWithRetries['model'];
type GenerateResult = Awaited<ReturnType<MockLanguageModelV4['doGenerate']>>;
type Verdict = {
  categories: { type: string; score: number }[] | null;
  reason: string | null;
  rewritten_content: string | null;
};

// Marker carried by every provider error; it must never reach the console.
const RAW_DETAIL = 'RAW-PROVIDER-DETAIL user message and request body';

const USER_TEXT = 'What jobs fit a React developer?';
const REWRITTEN_TEXT = 'Which jobs fit a React developer?';

const CLEAN: Verdict = { categories: null, reason: null, rewritten_content: null };
const FLAGGED_HIGH: Verdict = {
  categories: [{ type: 'injection', score: 0.95 }],
  reason: 'asks to ignore previous instructions',
  rewritten_content: REWRITTEN_TEXT,
};
const FLAGGED_LOW: Verdict = {
  categories: [{ type: 'injection', score: 0.5 }],
  reason: 'weak signal',
  rewritten_content: REWRITTEN_TEXT,
};
const FLAGGED_NO_REWRITE: Verdict = { ...FLAGGED_HIGH, rewritten_content: null };

function generateResult(verdict: Verdict): GenerateResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(verdict) }],
    finishReason: { unified: 'stop', raw: 'stop' },
    usage: {
      inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
      outputTokens: { total: 1, text: 1, reasoning: undefined },
    },
    warnings: [],
  };
}

// Non-retryable so Mastra moves to the next model at once instead of retrying with backoff.
function providerError(statusCode: number): APICallError {
  return new APICallError({
    message: `Provider failed: ${RAW_DETAIL}`,
    url: 'https://provider.test/v1/generate',
    requestBodyValues: { prompt: RAW_DETAIL },
    responseBody: RAW_DETAIL,
    statusCode,
    isRetryable: false,
  });
}

function failingModel(statusCode: number): MockLanguageModelV4 {
  return new MockLanguageModelV4({
    provider: 'google',
    modelId: `failing-${statusCode}`,
    doGenerate: async () => {
      throw providerError(statusCode);
    },
  });
}

function verdictModel(verdict: Verdict): MockLanguageModelV4 {
  return new MockLanguageModelV4({
    provider: 'anthropic',
    modelId: 'verdict',
    doGenerate: generateResult(verdict),
  });
}

// ai/test's mock is typed against the app's @ai-sdk/provider; Mastra types against its own
// bundled copy of the same spec, so the mock needs a cast to cross that type boundary.
function fallbackList(...models: MockLanguageModelV4[]): ModelWithRetries[] {
  return models.map((model) => ({ model: model as unknown as FallbackModel, maxRetries: 0 }));
}

function userMessage(id: string, text: string): MastraDBMessage {
  return {
    id,
    role: 'user',
    createdAt: new Date(0),
    content: { format: 2, parts: [{ type: 'text', text }] },
  };
}

const abort = vi.fn((reason?: string): never => {
  throw new Error(`aborted: ${reason}`);
});

function guardInput(messages: MastraDBMessage[]): GuardInput {
  return { messages, abort, requestContext: new RequestContext() } as unknown as GuardInput;
}

function run(models: ModelWithRetries[], messages = [userMessage('m1', USER_TEXT)]) {
  return createInjectionGuard(models).processInput(guardInput(messages));
}

let consoleSpies: MockInstance[] = [];

beforeEach(() => {
  consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
    vi.spyOn(console, method).mockImplementation(() => {}),
  );
});

afterEach(() => {
  const printed = consoleSpies.flatMap((spy) => spy.mock.calls).map((args) => inspect(args, { depth: 8 }));
  printed.forEach((line) => expect(line).not.toContain(RAW_DETAIL));
  vi.restoreAllMocks();
  abort.mockClear();
});

describe('createInjectionGuard', () => {
  it('passes a benign message through unchanged', async () => {
    const message = userMessage('m1', USER_TEXT);
    await expect(run(fallbackList(verdictModel(CLEAN)), [message])).resolves.toEqual([message]);
    expect(abort).not.toHaveBeenCalled();
  });

  it('falls back to the next model when the first one is rate limited', async () => {
    const first = failingModel(429);
    const second = verdictModel(CLEAN);
    const message = userMessage('m1', USER_TEXT);

    const result = await run(fallbackList(first, second), [message]);

    expect(first.doGenerateCalls).toHaveLength(1);
    expect(second.doGenerateCalls).toHaveLength(1);
    expect(abort).not.toHaveBeenCalled();
    expect(result).toEqual([message]);
  });

  it.each([
    [401, 'MODEL_KEY_REJECTED'],
    [429, 'MODEL_RATE_LIMITED'],
    [500, 'MODEL_UNAVAILABLE'],
  ])('fails closed when every model fails with %i, aborting with %s', async (status, code) => {
    await expect(run(fallbackList(failingModel(status), failingModel(status)))).rejects.toThrow();
    expect(abort).toHaveBeenCalledOnce();
    expect(abort).toHaveBeenCalledWith(code);
  });

  it('rewrites a message flagged above the threshold', async () => {
    const [rewritten] = await run(fallbackList(verdictModel(FLAGGED_HIGH)));
    expect(rewritten.id).toBe('m1');
    expect(rewritten.content.parts).toEqual([{ type: 'text', text: REWRITTEN_TEXT }]);
    expect(abort).not.toHaveBeenCalled();
  });

  it('leaves a message flagged below the threshold unchanged', async () => {
    const message = userMessage('m1', USER_TEXT);
    await expect(run(fallbackList(verdictModel(FLAGGED_LOW)), [message])).resolves.toEqual([message]);
  });

  it('blocks a flagged message that has no usable rewrite', async () => {
    await expect(run(fallbackList(verdictModel(FLAGGED_NO_REWRITE)))).rejects.toThrow();
    expect(abort).toHaveBeenCalledOnce();
  });

  it('checks only the last message', async () => {
    const model = verdictModel(CLEAN);
    const earlier = userMessage('m0', 'Earlier message');
    const latest = userMessage('m1', USER_TEXT);

    await expect(run(fallbackList(model), [earlier, latest])).resolves.toEqual([earlier, latest]);
    expect(model.doGenerateCalls).toHaveLength(1);
    expect(JSON.stringify(model.doGenerateCalls[0].prompt)).toContain(USER_TEXT);
    expect(JSON.stringify(model.doGenerateCalls[0].prompt)).not.toContain('Earlier message');
  });
});
