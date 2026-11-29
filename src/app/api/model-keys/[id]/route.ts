import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  ModelKeyStoreUnavailable,
  readModelKeys,
  writeModelKeys,
} from '../../_lib/modelKeyStore'
import { guardUserId } from '../../_lib/guardUserId'
import {
  moveKey,
  removeKey,
  toPublicKeys,
} from '../../../../shared/lib/modelKeyList'

type KeyRouteContext = {
  params: Promise<{ id: string }>
}

const MoveKeyBodySchema = z.object({
  direction: z.enum(['up', 'down']),
})

function codeResponse(code: string, status: number): Response {
  return NextResponse.json({ code }, { status })
}

export async function PATCH(
  req: Request,
  context: KeyRouteContext,
): Promise<Response> {
  const session = await guardUserId(req)
  if (session instanceof Response) return session

  const body = MoveKeyBodySchema.safeParse(await req.json().catch(() => null))
  if (!body.success) return codeResponse('INVALID_INPUT', 400)
  const { id } = await context.params

  try {
    const existing = await readModelKeys(session.userId)
    const moved = moveKey(existing, id, body.data.direction)
    if (typeof moved === 'string') return codeResponse(moved, 404)

    await writeModelKeys(session.userId, moved)
    return NextResponse.json(toPublicKeys(moved))
  } catch (error) {
    if (error instanceof ModelKeyStoreUnavailable) {
      return codeResponse('KEY_STORE_UNAVAILABLE', 503)
    }
    throw error
  }
}

export async function DELETE(
  req: Request,
  context: KeyRouteContext,
): Promise<Response> {
  const session = await guardUserId(req)
  if (session instanceof Response) return session

  const { id } = await context.params

  try {
    const existing = await readModelKeys(session.userId)
    const remaining = removeKey(existing, id)
    if (typeof remaining === 'string') return codeResponse(remaining, 404)

    await writeModelKeys(session.userId, remaining)
    return NextResponse.json(toPublicKeys(remaining))
  } catch (error) {
    if (error instanceof ModelKeyStoreUnavailable) {
      return codeResponse('KEY_STORE_UNAVAILABLE', 503)
    }
    throw error
  }
}
