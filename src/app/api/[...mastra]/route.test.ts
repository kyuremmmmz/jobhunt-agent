import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mastraGet = vi.fn()
const mastraPost = vi.fn()
const guardMock = vi.fn()

vi.mock('../../../mastra', () => ({ mastra: {} }))
vi.mock('@mastra/next', () => ({
  createNextRouteHandler: () => ({
    GET: mastraGet,
    POST: mastraPost,
    PUT: mastraPost,
    DELETE: mastraPost,
    PATCH: mastraPost,
    OPTIONS: mastraPost,
    HEAD: mastraPost,
  }),
}))
vi.mock('../_lib/guardSignedIn', () => ({ guardSignedIn: (req: Request) => guardMock(req) }))

const req = new Request('http://localhost/api/agents')

describe('Mastra catch-all route', () => {
  beforeEach(() => {
    vi.resetModules()
    mastraGet.mockReset().mockResolvedValue(new Response('ok'))
    mastraPost.mockReset().mockResolvedValue(new Response('ok'))
    guardMock.mockReset().mockResolvedValue({ userId: 'user_1' })
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('returns 404 for every method in production without reaching Mastra or the guard', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const route = await import('./route')
    const methods = [route.GET, route.POST, route.PUT, route.DELETE, route.PATCH, route.OPTIONS, route.HEAD]
    for (const handler of methods) {
      expect((await handler(req)).status).toBe(404)
    }
    expect(mastraGet).not.toHaveBeenCalled()
    expect(mastraPost).not.toHaveBeenCalled()
    expect(guardMock).not.toHaveBeenCalled()
  })

  it('delegates to Mastra in development for a signed-in user', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const route = await import('./route')
    expect((await route.GET(req)).status).toBe(200)
    expect(mastraGet).toHaveBeenCalledTimes(1)
  })

  it('still rejects signed-out requests in development', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    guardMock.mockResolvedValue(new Response(null, { status: 401 }))
    const route = await import('./route')
    expect((await route.POST(req)).status).toBe(401)
    expect(mastraPost).not.toHaveBeenCalled()
  })
})
