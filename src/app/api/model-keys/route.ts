import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  ModelKeyStoreUnavailable,
  readModelKeys,
  writeModelKeys,
} from '../_lib/modelKeyStore'
import { guardUserId } from '../_lib/guardUserId'
import { verifyModelKey } from '../_lib/verifyModelKey'
import {
  addKey,
  maskLast4,
  toPublicKeys,
} from '../../../shared/lib/modelKeyList'
import type { StoredModelKey } from '../../../shared/model/modelKey'

const AddKeyBodySchema = z.object({
  provider: z.enum(['google', 'anthropic', 'openai']),
  apiKey: z.string().trim().min(1),
})

function codeResponse(code: string, status: number): Response {
  return NextResponse.json({ code }, { status })
}

function storeUnavailable(): Response {
  return codeResponse('KEY_STORE_UNAVAILABLE', 503)
}

export async function GET(req: Request): Promise<Response> {
  const session = await guardUserId(req)
  if (session instanceof Response) return session

  try {
    const keys = await readModelKeys(session.userId)
    return NextResponse.json(toPublicKeys(keys))
  } catch (error) {
    if (error instanceof ModelKeyStoreUnavailable) return storeUnavailable()
    throw error
  }
}

export async function POST(req: Request): Promise<Response> {
  const session = await guardUserId(req)
  if (session instanceof Response) return session

  const body = AddKeyBodySchema.safeParse(await req.json().catch(() => null))
  if (!body.success) return codeResponse('INVALID_INPUT', 400)
  const { provider, apiKey } = body.data

  try {
    const existing = await readModelKeys(session.userId)
    const newKey: StoredModelKey = {
      id: crypto.randomUUID(),
      provider,
      apiKey,
      last4: maskLast4(apiKey),
      savedAt: Date.now(),
    }

    // Cheap list rules first so a bad request never costs a provider call.
    const added = addKey(existing, newKey)
    if (typeof added === 'string') return codeResponse(added, 400)

    let accepted: boolean
    try {
      accepted = await verifyModelKey(provider, apiKey)
    } catch {
      return codeResponse('KEY_CHECK_UNAVAILABLE', 503)
    }
    if (!accepted) return codeResponse('KEY_REJECTED', 422)

    await writeModelKeys(session.userId, added)
    return NextResponse.json(toPublicKeys(added), { status: 201 })
  } catch (error) {
    if (error instanceof ModelKeyStoreUnavailable) return storeUnavailable()
    throw error
  }
}
