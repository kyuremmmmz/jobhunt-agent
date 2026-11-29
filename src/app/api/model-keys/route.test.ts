import { beforeEach, describe, expect, it, vi } from 'vitest'

const authMock = vi.fn()
vi.mock('@clerk/nextjs/server', () => ({ auth: () => authMock() }))

const readModelKeys = vi.fn()
const writeModelKeys = vi.fn()
const { ModelKeyStoreUnavailable } = vi.hoisted(() => ({
  ModelKeyStoreUnavailable: class extends Error {},
}))
vi.mock('../_lib/modelKeyStore', () => ({
  readModelKeys: (...args: unknown[]) => readModelKeys(...args),
  writeModelKeys: (...args: unknown[]) => writeModelKeys(...args),
  ModelKeyStoreUnavailable,
}))

const verifyModelKey = vi.fn()
vi.mock('../_lib/verifyModelKey', () => ({
  verifyModelKey: (...args: unknown[]) => verifyModelKey(...args),
}))

import { GET, POST } from './route'
import { DELETE, PATCH } from './[id]/route'

const RAW_KEY = 'sk-secret-key-abcd1234'

const stored = (id: string, provider: 'google' | 'anthropic' | 'openai') => ({
  id,
  provider,
  apiKey: RAW_KEY,
  last4: '1234',
  savedAt: 1,
})

function jsonRequest(method: string, body?: unknown): Request {
  return new Request('http://localhost/api/model-keys', {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

const idContext = (id: string) => ({ params: Promise.resolve({ id }) })

async function bodyText(res: Response): Promise<string> {
  return res.text()
}

describe('model-keys routes', () => {
  beforeEach(() => {
    authMock.mockReset()
    readModelKeys.mockReset()
    writeModelKeys.mockReset()
    verifyModelKey.mockReset()
    authMock.mockResolvedValue({ userId: 'user_1' })
    readModelKeys.mockResolvedValue([])
  })

  it('returns 401 when signed out on every handler', async () => {
    authMock.mockResolvedValue({ userId: null })
    expect((await GET(jsonRequest('GET'))).status).toBe(401)
    expect((await POST(jsonRequest('POST', {}))).status).toBe(401)
    expect(
      (await PATCH(jsonRequest('PATCH', {}), idContext('a'))).status,
    ).toBe(401)
    expect((await DELETE(jsonRequest('DELETE'), idContext('a'))).status).toBe(
      401,
    )
  })

  it('GET lists public keys without apiKey', async () => {
    readModelKeys.mockResolvedValue([stored('a', 'google')])
    const res = await GET(jsonRequest('GET'))
    const text = await bodyText(res)
    expect(res.status).toBe(200)
    expect(text).not.toContain(RAW_KEY)
    expect(text).not.toContain('apiKey')
    expect(text).toContain('1234')
  })

  it('GET answers 503 when the store is unavailable', async () => {
    readModelKeys.mockRejectedValue(new ModelKeyStoreUnavailable())
    const res = await GET(jsonRequest('GET'))
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ code: 'KEY_STORE_UNAVAILABLE' })
  })

  it('POST rejects invalid input with 400', async () => {
    const res = await POST(jsonRequest('POST', { provider: 'nope', apiKey: '' }))
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ code: 'INVALID_INPUT' })
  })

  it('POST rejected key answers 422 and does not write', async () => {
    verifyModelKey.mockResolvedValue(false)
    const res = await POST(
      jsonRequest('POST', { provider: 'google', apiKey: RAW_KEY }),
    )
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ code: 'KEY_REJECTED' })
    expect(writeModelKeys).not.toHaveBeenCalled()
  })

  it('POST check failure answers 503 without provider text and does not write', async () => {
    verifyModelKey.mockRejectedValue(new Error(`boom ${RAW_KEY}`))
    const res = await POST(
      jsonRequest('POST', { provider: 'google', apiKey: RAW_KEY }),
    )
    const text = await bodyText(res)
    expect(res.status).toBe(503)
    expect(JSON.parse(text)).toEqual({ code: 'KEY_CHECK_UNAVAILABLE' })
    expect(text).not.toContain(RAW_KEY)
    expect(writeModelKeys).not.toHaveBeenCalled()
  })

  it('POST success saves, returns 201 with last4 and no apiKey', async () => {
    verifyModelKey.mockResolvedValue(true)
    const res = await POST(
      jsonRequest('POST', { provider: 'google', apiKey: RAW_KEY }),
    )
    const text = await bodyText(res)
    expect(res.status).toBe(201)
    expect(text).not.toContain(RAW_KEY)
    expect(text).not.toContain('apiKey')
    expect(JSON.parse(text)[0].last4).toBe('1234')
    expect(writeModelKeys).toHaveBeenCalledWith('user_1', [
      expect.objectContaining({ provider: 'google', apiKey: RAW_KEY }),
    ])
  })

  it('POST duplicate provider answers 400 and does not write', async () => {
    readModelKeys.mockResolvedValue([stored('a', 'google')])
    const res = await POST(
      jsonRequest('POST', { provider: 'google', apiKey: RAW_KEY }),
    )
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ code: 'DUPLICATE_PROVIDER' })
    expect(verifyModelKey).not.toHaveBeenCalled()
    expect(writeModelKeys).not.toHaveBeenCalled()
  })

  it('POST at the limit answers 400 LIMIT_REACHED', async () => {
    readModelKeys.mockResolvedValue([
      stored('a', 'google'),
      stored('b', 'anthropic'),
      stored('c', 'openai'),
    ])
    const res = await POST(
      jsonRequest('POST', { provider: 'google', apiKey: RAW_KEY }),
    )
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ code: 'LIMIT_REACHED' })
  })

  it('POST answers 503 when the store write fails', async () => {
    verifyModelKey.mockResolvedValue(true)
    writeModelKeys.mockRejectedValue(new ModelKeyStoreUnavailable())
    const res = await POST(
      jsonRequest('POST', { provider: 'google', apiKey: RAW_KEY }),
    )
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ code: 'KEY_STORE_UNAVAILABLE' })
  })

  it('PATCH moves a key and returns public keys', async () => {
    readModelKeys.mockResolvedValue([
      stored('a', 'google'),
      stored('b', 'anthropic'),
    ])
    const res = await PATCH(
      jsonRequest('PATCH', { direction: 'up' }),
      idContext('b'),
    )
    const text = await bodyText(res)
    expect(res.status).toBe(200)
    expect(text).not.toContain(RAW_KEY)
    expect(JSON.parse(text).map((key: { id: string }) => key.id)).toEqual([
      'b',
      'a',
    ])
    expect(writeModelKeys).toHaveBeenCalled()
  })

  it('PATCH unknown id answers 404; bad body answers 400', async () => {
    const missing = await PATCH(
      jsonRequest('PATCH', { direction: 'up' }),
      idContext('zzz'),
    )
    expect(missing.status).toBe(404)
    const bad = await PATCH(
      jsonRequest('PATCH', { direction: 'sideways' }),
      idContext('zzz'),
    )
    expect(bad.status).toBe(400)
  })

  it('DELETE removes a key', async () => {
    readModelKeys.mockResolvedValue([stored('a', 'google')])
    const res = await DELETE(jsonRequest('DELETE'), idContext('a'))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual([])
    expect(writeModelKeys).toHaveBeenCalledWith('user_1', [])
  })

  it('DELETE unknown id answers 404', async () => {
    const res = await DELETE(jsonRequest('DELETE'), idContext('zzz'))
    expect(res.status).toBe(404)
    expect(writeModelKeys).not.toHaveBeenCalled()
  })
})
