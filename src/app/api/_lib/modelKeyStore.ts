import { clerkClient } from '@clerk/nextjs/server'
import { z } from 'zod'
import type { StoredModelKey } from '../../../shared/model/modelKey'

const StoredModelKeySchema = z.object({
  id: z.string(),
  provider: z.enum(['google', 'anthropic', 'openai']),
  apiKey: z.string(),
  last4: z.string(),
  savedAt: z.number(),
})

const StoredModelKeyListSchema = z.array(StoredModelKeySchema)

/** Clerk could not be reached or failed. The message never carries key material or Clerk's error body. */
export class ModelKeyStoreUnavailable extends Error {
  constructor() {
    super('Model key store is unavailable')
    this.name = 'ModelKeyStoreUnavailable'
  }
}

/** Reads the user's saved keys. Absent or malformed metadata yields []. */
export async function readModelKeys(userId: string): Promise<StoredModelKey[]> {
  let privateMetadata: Record<string, unknown>
  try {
    const client = await clerkClient()
    const user = await client.users.getUser(userId)
    privateMetadata = user.privateMetadata
  } catch {
    throw new ModelKeyStoreUnavailable()
  }
  const parsed = StoredModelKeyListSchema.safeParse(privateMetadata.modelKeys)
  return parsed.success ? parsed.data : []
}

/** Replaces the user's saved key list in Clerk private metadata. */
export async function writeModelKeys(
  userId: string,
  keys: StoredModelKey[],
): Promise<void> {
  try {
    const client = await clerkClient()
    await client.users.updateUserMetadata(userId, {
      privateMetadata: { modelKeys: keys },
    })
  } catch {
    throw new ModelKeyStoreUnavailable()
  }
}
