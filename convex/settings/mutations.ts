import { v } from 'convex/values';
import { mutation, type MutationCtx } from '../_generated/server';
import { getOwner } from '../lib/auth';
import { err, ok, resultOf } from '../lib/result';
import { isValidSalary } from '../../src/shared/lib/settingsRules';
import {
  setResumeArgs,
  settingsInput,
  type SettingsDoc,
  type SettingsInput,
  type StorageId,
  type StoredResume,
} from './model';

const RESUME_TYPES: ReadonlySet<string> = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const MAX_RESUME_BYTES = 5 * 1024 * 1024;

// Used when a resume arrives before the profile was ever saved.
const BLANK_SETTINGS: SettingsInput = {
  fullName: '',
  headline: '',
  location: '',
  targetRoles: '',
  preferredLocations: '',
  arrangements: [],
  minSalary: '',
  notifications: {
    newMatches: true,
    interviewReminders: true,
    weeklySummary: false,
  },
};

/** Same rules as the Settings form (views/settings/lib/validateSettings.ts). */
function isValidSettings(input: SettingsInput): boolean {
  if (!input.fullName.trim()) return false;
  if (!isValidSalary(input.minSalary)) return false;
  return input.arrangements.length > 0;
}

function ownSettings(ctx: MutationCtx, owner: string): Promise<SettingsDoc | null> {
  return ctx.db
    .query('settings')
    .withIndex('by_ownerTokenIdentifier', (q) => q.eq('ownerTokenIdentifier', owner))
    .unique();
}

async function isResumeFile(ctx: MutationCtx, storageId: StorageId): Promise<boolean> {
  const file = await ctx.db.system.get('_storage', storageId);
  if (!file) return false;
  return RESUME_TYPES.has(file.contentType ?? '') && file.size <= MAX_RESUME_BYTES;
}

export const save = mutation({
  args: settingsInput,
  returns: resultOf(v.null()),
  handler: async (ctx, input) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');
    if (!isValidSettings(input)) return err('INVALID_INPUT');

    const existing = await ownSettings(ctx, owner);
    if (existing) {
      await ctx.db.patch('settings', existing._id, input);
    } else {
      await ctx.db.insert('settings', {
        ...input,
        ownerTokenIdentifier: owner,
        resume: null,
      });
    }

    return ok(null);
  },
});

export const generateResumeUploadUrl = mutation({
  args: {},
  returns: resultOf(v.string()),
  handler: async (ctx) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');
    return ok(await ctx.storage.generateUploadUrl());
  },
});

export const setResume = mutation({
  args: setResumeArgs,
  returns: resultOf(v.null()),
  handler: async (ctx, { storageId, fileName }) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    if (!(await isResumeFile(ctx, storageId))) {
      await ctx.storage.delete(storageId);
      return err('INVALID_FILE');
    }

    const resume: StoredResume = {
      storageId,
      fileName,
      updatedAt: new Date().toISOString(),
    };
    const existing = await ownSettings(ctx, owner);

    if (!existing) {
      await ctx.db.insert('settings', {
        ...BLANK_SETTINGS,
        ownerTokenIdentifier: owner,
        resume,
      });
      return ok(null);
    }

    if (existing.resume && existing.resume.storageId !== storageId) {
      await ctx.storage.delete(existing.resume.storageId);
    }
    await ctx.db.patch('settings', existing._id, { resume });
    return ok(null);
  },
});

/** Deletes the resume file and clears it from the profile. Nothing to remove is fine. */
export const removeResume = mutation({
  args: {},
  returns: resultOf(v.null()),
  handler: async (ctx) => {
    const owner = await getOwner(ctx);
    if (!owner) return err('UNAUTHENTICATED');

    const existing = await ownSettings(ctx, owner);
    if (!existing?.resume) return ok(null);

    await ctx.storage.delete(existing.resume.storageId);
    await ctx.db.patch('settings', existing._id, { resume: null });
    return ok(null);
  },
});
