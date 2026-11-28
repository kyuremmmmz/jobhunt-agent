import type { MutationCtx, QueryCtx } from '../_generated/server';

export async function getOwner(ctx: QueryCtx | MutationCtx): Promise<string | null> {
  const identity = await ctx.auth.getUserIdentity();
  return identity ? identity.tokenIdentifier : null;
}
