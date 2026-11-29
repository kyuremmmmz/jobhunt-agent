import { beforeEach, describe, expect, it, vi } from 'vitest'

const generate = vi.fn()
const agentConfigs: unknown[] = []
vi.mock('@mastra/core/agent', () => ({
  Agent: class {
    constructor(config: unknown) {
      agentConfigs.push(config)
    }
    generate(...args: unknown[]) {
      return generate(...args)
    }
  },
}))

import { verifyModelKey } from './verifyModelKey'

const GOOGLE_INVALID_BODY =
  '{"error":{"code":400,"status":"INVALID_ARGUMENT","details":[{"reason": "API_KEY_INVALID"}]}}'

describe('verifyModelKey', () => {
  beforeEach(() => {
    generate.mockReset()
    agentConfigs.length = 0
  })

  it('returns true when the call succeeds, with a small output cap', async () => {
    generate.mockResolvedValue({})
    expect(await verifyModelKey('google', 'k')).toBe(true)
    expect(generate).toHaveBeenCalledWith('ping', {
      modelSettings: { maxOutputTokens: 16, maxRetries: 0 },
    })
  })

  it.each([
    ['401 on the error', { statusCode: 401 }],
    ['403 on the cause', { cause: { status: 403 } }],
    ['401 on lastError', { lastError: { statusCode: 401 } }],
    [
      'Google 400 API_KEY_INVALID in responseBody',
      { statusCode: 400, responseBody: GOOGLE_INVALID_BODY },
    ],
    [
      'Google 400 API_KEY_INVALID on the cause',
      { cause: { statusCode: 400, responseBody: GOOGLE_INVALID_BODY } },
    ],
  ])('returns false for %s', async (_name, shape) => {
    generate.mockRejectedValue(Object.assign(new Error('x'), shape))
    expect(await verifyModelKey('google', 'k')).toBe(false)
  })

  it.each([
    ['other 400', { statusCode: 400, responseBody: '{"error":"bad param"}' }],
    ['500', { statusCode: 500 }],
    ['plain error', {}],
  ])('rethrows for %s', async (_name, shape) => {
    const error = Object.assign(new Error('x'), shape)
    generate.mockRejectedValue(error)
    await expect(verifyModelKey('google', 'k')).rejects.toBe(error)
  })
})
