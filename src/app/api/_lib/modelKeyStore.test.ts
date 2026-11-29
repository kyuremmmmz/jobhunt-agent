import { beforeEach, describe, expect, it, vi } from 'vitest'

const getUserMock = vi.fn()
const updateUserMetadataMock = vi.fn()

vi.mock('@clerk/nextjs/server', () => ({
  clerkClient: async () => ({
    users: {
      getUser: getUserMock,
      updateUserMetadata: updateUserMetadataMock,
    },
  }),
}))

import {
  ModelKeyStoreUnavailable,
  readModelKeys,
  writeModelKeys,
} from './modelKeyStore'

const SECRET = 'sk-secret-key-1234'

const validKey = {
  id: 'key_1',
  provider: 'openai',
  apiKey: SECRET,
  last4: '1234',
  savedAt: 1700000000000,
} as const

describe('modelKeyStore', () => {
  beforeEach(() => {
    getUserMock.mockReset()
    updateUserMetadataMock.mockReset()
  })

  it('returns [] when metadata has no modelKeys', async () => {
    getUserMock.mockResolvedValue({ privateMetadata: {} })
    expect(await readModelKeys('user_1')).toEqual([])
  })

  it('returns [] when an entry is malformed', async () => {
    getUserMock.mockResolvedValue({
      privateMetadata: { modelKeys: [validKey, { id: 'x', provider: 'nope' }] },
    })
    expect(await readModelKeys('user_1')).toEqual([])
  })

  it('returns [] when modelKeys is not a list', async () => {
    getUserMock.mockResolvedValue({ privateMetadata: { modelKeys: 'oops' } })
    expect(await readModelKeys('user_1')).toEqual([])
  })

  it('round-trips a valid list', async () => {
    await writeModelKeys('user_1', [validKey])
    expect(updateUserMetadataMock).toHaveBeenCalledWith('user_1', {
      privateMetadata: { modelKeys: [validKey] },
    })
    getUserMock.mockResolvedValue({ privateMetadata: { modelKeys: [validKey] } })
    expect(await readModelKeys('user_1')).toEqual([validKey])
  })

  it('wraps a Clerk read failure without leaking details', async () => {
    getUserMock.mockRejectedValue(new Error(`boom ${SECRET}`))
    const error = await readModelKeys('user_1').catch((e) => e)
    expect(error).toBeInstanceOf(ModelKeyStoreUnavailable)
    expect(error.message).not.toContain(SECRET)
    expect(error.message).not.toContain('boom')
  })

  it('wraps a Clerk write failure without leaking the key', async () => {
    updateUserMetadataMock.mockRejectedValue(new Error(`bad body ${SECRET}`))
    const error = await writeModelKeys('user_1', [validKey]).catch((e) => e)
    expect(error).toBeInstanceOf(ModelKeyStoreUnavailable)
    expect(error.message).not.toContain(SECRET)
    expect(error.message).not.toContain('bad body')
  })
})
