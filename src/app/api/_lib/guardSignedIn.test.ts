import { beforeEach, describe, expect, it, vi } from 'vitest'

const authMock = vi.fn()
vi.mock('@clerk/nextjs/server', () => ({ auth: () => authMock() }))

import { guardSignedIn } from './guardSignedIn'

const req = new Request('http://localhost/api/chat')

describe('guardSignedIn', () => {
  beforeEach(() => {
    authMock.mockReset()
  })

  it('returns the auth object for a signed-in user', async () => {
    const session = { userId: 'user_123' }
    authMock.mockResolvedValue(session)
    expect(await guardSignedIn(req)).toBe(session)
  })

  it('returns 401 when signed out', async () => {
    authMock.mockResolvedValue({ userId: null })
    const res = (await guardSignedIn(req)) as Response
    expect(res.status).toBe(401)
  })
})
