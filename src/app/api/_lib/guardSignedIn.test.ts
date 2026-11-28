import { beforeEach, describe, expect, it, vi } from 'vitest'

const authMock = vi.fn()
vi.mock('@clerk/nextjs/server', () => ({ auth: () => authMock() }))

import { guardOwner } from './guardOwner'

const req = new Request('http://localhost/api/chat')

describe('guardOwner', () => {
  beforeEach(() => {
    process.env.OWNER_CLERK_USER_ID = 'owner'
    authMock.mockReset()
  })

  it('returns the auth object for the owner', async () => {
    const session = { userId: 'owner' }
    authMock.mockResolvedValue(session)
    expect(await guardOwner(req)).toBe(session)
  })

  it('returns 401 when signed out', async () => {
    authMock.mockResolvedValue({ userId: null })
    const res = (await guardOwner(req)) as Response
    expect(res.status).toBe(401)
  })

  it('returns 403 for another user', async () => {
    authMock.mockResolvedValue({ userId: 'someone-else' })
    const res = (await guardOwner(req)) as Response
    expect(res.status).toBe(403)
  })
})
