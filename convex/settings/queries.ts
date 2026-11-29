import { v } from 'convex/values';
import { query } from '../_generated/server';
import { getOwner } from '../lib/auth';
import { err, ok, resultOf } from '../lib/result';
import { toResumeDownload, toSettingsView } from './mappers';
import { resumeDownload, settingsView } from './model';

export const get = query({
  args: {},
  returns: resultOf(v.union(settingsView, v.null())),
  handler: async (ctx) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const settings = await ctx.db
      .query('settings')
      .withIndex('by_ownerTokenIdentifier', (q) => q.eq('ownerTokenIdentifier', owner))
      .unique();

    return ok(settings ? toSettingsView(settings) : null);
  },
});

/** For server routes only: the owner's resume as a download link. */
export const resumeFileUrl = query({
  args: {},
  returns: resultOf(resumeDownload),
  handler: async (ctx) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const settings = await ctx.db
      .query('settings')
      .withIndex('by_ownerTokenIdentifier', (q) => q.eq('ownerTokenIdentifier', owner))
      .unique();
    if (!settings?.resume) return err('NOT_FOUND');

    const { storageId, fileName } = settings.resume;
    const file = await ctx.db.system.get('_storage', storageId);
    const url = await ctx.storage.getUrl(storageId);
    if (!file || !url) return err('NOT_FOUND');

    return ok(toResumeDownload(url, fileName, file.contentType ?? 'application/octet-stream'));
  },
});
