import type { MutationCtx, QueryCtx } from '../_generated/server';

export async function requireOwner(ctx: QueryCtx | MutationCtx): Promise<string> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error('Not authenticated');
  return identity.tokenIdentifier;
}
