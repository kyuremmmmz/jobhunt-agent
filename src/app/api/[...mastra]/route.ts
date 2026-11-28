import { mastra } from '@/mastra'
import { createNextRouteHandler } from '@mastra/next'
import { guardOwner } from '../_lib/guardOwner'

const handlers = createNextRouteHandler({ mastra })

// Owner check first (defense in depth behind src/proxy.ts), then delegate to Mastra.
function guarded<A extends unknown[]>(handler: (req: Request, ...args: A) => Promise<Response> | Response) {
  return async (req: Request, ...args: A): Promise<Response> => {
    const denied = await guardOwner(req)
    if (denied instanceof Response) return denied
    return handler(req, ...args)
  }
}

export const GET = guarded(handlers.GET)
export const POST = guarded(handlers.POST)
export const PUT = guarded(handlers.PUT)
export const DELETE = guarded(handlers.DELETE)
export const PATCH = guarded(handlers.PATCH)
export const OPTIONS = guarded(handlers.OPTIONS)
export const HEAD = guarded(handlers.HEAD)
