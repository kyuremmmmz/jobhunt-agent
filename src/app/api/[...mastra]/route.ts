import { mastra } from '../../../mastra'
import { createNextRouteHandler } from '@mastra/next'
import { guardSignedIn } from '../_lib/guardSignedIn'

const handlers = createNextRouteHandler({ mastra })

// Sign-in check first (defense in depth behind src/proxy.ts), then delegate to Mastra.
function guarded<A extends unknown[]>(handler: (req: Request, ...args: A) => Promise<Response> | Response) {
  return async (req: Request, ...args: A): Promise<Response> => {
    const denied = await guardSignedIn(req)
    if (denied instanceof Response) return denied
    return handler(req, ...args)
  }
}

// Production: this raw Mastra API (agents, memory, Knowledge) is dev-only, for Studio.
// It would let any signed-in user act outside the per-user chat routes, so it is closed.
const isProduction = process.env.NODE_ENV === 'production'

function notFound(): Response {
  return new Response(null, { status: 404 })
}

function devOnly(handler: (req: Request) => Promise<Response> | Response) {
  return isProduction ? notFound : guarded(handler)
}

export const GET = devOnly(handlers.GET)
export const POST = devOnly(handlers.POST)
export const PUT = devOnly(handlers.PUT)
export const DELETE = devOnly(handlers.DELETE)
export const PATCH = devOnly(handlers.PATCH)
export const OPTIONS = devOnly(handlers.OPTIONS)
export const HEAD = devOnly(handlers.HEAD)
