// @vitest-environment edge-runtime
/// <reference types="vite/client" />
import { convexTest } from 'convex-test';
import { describe, expect, it } from 'vitest';
import { api } from '../_generated/api';
import schema from '../schema';
import type { SettingsInput, StorageId } from './model';

const modules = import.meta.glob('/convex/**/*.*s');

function createTest() {
  return convexTest(schema, modules);
}

type TestConvex = ReturnType<typeof createTest>;

const OWNER = { tokenIdentifier: 'owner' };
const PDF = 'application/pdf';

function settingsInput(overrides: Partial<SettingsInput> = {}): SettingsInput {
  return {
    fullName: 'Owner Name',
    headline: 'Frontend engineer',
    location: 'Manila',
    targetRoles: 'Frontend engineer',
    preferredLocations: 'Remote',
    arrangements: ['REMOTE'],
    minSalary: '90,000',
    notifications: {
      newMatches: true,
      interviewReminders: true,
      weeklySummary: false,
    },
    ...overrides,
  };
}

function storeFile(t: TestConvex, type: string, bytes = 'file'): Promise<StorageId> {
  return t.run((ctx) => ctx.storage.store(new Blob([bytes], { type })));
}

function fileExists(t: TestConvex, storageId: StorageId): Promise<boolean> {
  return t.run(async (ctx) => (await ctx.db.system.get('_storage', storageId)) !== null);
}

async function readSettings(t: TestConvex) {
  const result = await t.withIdentity(OWNER).query(api.settings.queries.get, {});
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

describe('settings.get', () => {
  it('rejects signed-out readers', async () => {
    const t = createTest();

    await expect(t.query(api.settings.queries.get, {})).resolves.toEqual({
      ok: false,
      error: 'UNAUTHENTICATED',
    });
  });

  it('returns null before anything is saved', async () => {
    const t = createTest();

    expect(await readSettings(t)).toBeNull();
  });
});

describe('settings.save', () => {
  it('saves, then updates the same row', async () => {
    const t = createTest();
    const owner = t.withIdentity(OWNER);

    await owner.mutation(api.settings.mutations.save, settingsInput());
    await owner.mutation(api.settings.mutations.save, settingsInput({ headline: 'Full-stack engineer' }));

    expect(await readSettings(t)).toEqual({ ...settingsInput({ headline: 'Full-stack engineer' }), resume: null });
    const rows = await t.run((ctx) => ctx.db.query('settings').take(10));
    expect(rows).toHaveLength(1);
  });

  it('rejects input the form would reject', async () => {
    const t = createTest();
    const owner = t.withIdentity(OWNER);

    const blankName = await owner.mutation(api.settings.mutations.save, settingsInput({ fullName: '  ' }));
    const badSalary = await owner.mutation(api.settings.mutations.save, settingsInput({ minSalary: '90k' }));
    const noArrangement = await owner.mutation(api.settings.mutations.save, settingsInput({ arrangements: [] }));

    expect([blankName, badSalary, noArrangement]).toEqual([
      { ok: false, error: 'INVALID_INPUT' },
      { ok: false, error: 'INVALID_INPUT' },
      { ok: false, error: 'INVALID_INPUT' },
    ]);
    expect(await readSettings(t)).toBeNull();
  });
});

describe('settings.setResume', () => {
  it('keeps a PDF and shows its name', async () => {
    const t = createTest();
    const storageId = await storeFile(t, PDF);

    const result = await t.withIdentity(OWNER).mutation(api.settings.mutations.setResume, {
      storageId,
      fileName: 'resume.pdf',
    });

    expect(result).toEqual({ ok: true, data: null });
    expect((await readSettings(t))?.resume?.fileName).toBe('resume.pdf');
  });

  it('rejects a file that is not a resume type, and deletes it', async () => {
    const t = createTest();
    const storageId = await storeFile(t, 'text/html');

    const result = await t.withIdentity(OWNER).mutation(api.settings.mutations.setResume, {
      storageId,
      fileName: 'resume.html',
    });

    expect(result).toEqual({ ok: false, error: 'INVALID_FILE' });
    expect(await fileExists(t, storageId)).toBe(false);
  });

  it('deletes the old file when the resume is replaced', async () => {
    const t = createTest();
    const owner = t.withIdentity(OWNER);
    const first = await storeFile(t, PDF);
    const second = await storeFile(t, PDF);

    await owner.mutation(api.settings.mutations.setResume, { storageId: first, fileName: 'old.pdf' });
    await owner.mutation(api.settings.mutations.setResume, { storageId: second, fileName: 'new.pdf' });

    expect((await readSettings(t))?.resume?.fileName).toBe('new.pdf');
    expect(await fileExists(t, first)).toBe(false);
    expect(await fileExists(t, second)).toBe(true);
  });

  it('rejects signed-out callers', async () => {
    const t = createTest();
    const storageId = await storeFile(t, PDF);

    const result = await t.mutation(api.settings.mutations.setResume, { storageId, fileName: 'resume.pdf' });

    expect(result).toEqual({ ok: false, error: 'UNAUTHENTICATED' });
  });
});

describe('settings.removeResume', () => {
  it('deletes the file and clears it from the profile', async () => {
    const t = createTest();
    const owner = t.withIdentity(OWNER);
    const storageId = await storeFile(t, PDF);
    await owner.mutation(api.settings.mutations.setResume, { storageId, fileName: 'resume.pdf' });

    const result = await owner.mutation(api.settings.mutations.removeResume, {});

    expect(result).toEqual({ ok: true, data: null });
    expect((await readSettings(t))?.resume).toBeNull();
    expect(await fileExists(t, storageId)).toBe(false);
  });

  it('is fine when there is no resume', async () => {
    const t = createTest();

    const result = await t.withIdentity(OWNER).mutation(api.settings.mutations.removeResume, {});

    expect(result).toEqual({ ok: true, data: null });
  });

  it('rejects signed-out callers', async () => {
    const t = createTest();

    const result = await t.mutation(api.settings.mutations.removeResume, {});

    expect(result).toEqual({ ok: false, error: 'UNAUTHENTICATED' });
  });
});

describe('settings.resumeFileUrl', () => {
  it('gives the owner a download URL, name and type', async () => {
    const t = createTest();
    const owner = t.withIdentity(OWNER);
    const storageId = await storeFile(t, PDF);
    await owner.mutation(api.settings.mutations.setResume, { storageId, fileName: 'resume.pdf' });

    const result = await owner.query(api.settings.queries.resumeFileUrl, {});

    if (!result.ok) throw new Error(result.error);
    expect(result.data.fileName).toBe('resume.pdf');
    expect(result.data.contentType).toBe(PDF);
    expect(result.data.url).toMatch(/^https?:\/\//);
  });

  it('gives the upload time, so the server can tell which file a copy came from', async () => {
    const t = createTest();
    const owner = t.withIdentity(OWNER);
    const storageId = await storeFile(t, PDF);
    await owner.mutation(api.settings.mutations.setResume, { storageId, fileName: 'resume.pdf' });
    const settings = await owner.query(api.settings.queries.get, {});
    if (!settings.ok || !settings.data?.resume) throw new Error('no resume');

    const result = await owner.query(api.settings.queries.resumeFileUrl, {});

    if (!result.ok) throw new Error(result.error);
    expect(result.data.updatedAt).toBe(settings.data.resume.updatedAt);
    expect(result.data).not.toHaveProperty('storageId');
  });

  it('is NOT_FOUND for a user with no resume, even when another user has one', async () => {
    const t = createTest();
    const storageId = await storeFile(t, PDF);
    await t.withIdentity(OWNER).mutation(api.settings.mutations.setResume, { storageId, fileName: 'resume.pdf' });

    const result = await t.withIdentity({ tokenIdentifier: 'other' }).query(api.settings.queries.resumeFileUrl, {});

    expect(result).toEqual({ ok: false, error: 'NOT_FOUND' });
  });

  it('is NOT_FOUND when the owner has no resume', async () => {
    const t = createTest();

    const result = await t.withIdentity(OWNER).query(api.settings.queries.resumeFileUrl, {});

    expect(result).toEqual({ ok: false, error: 'NOT_FOUND' });
  });

  it('is NOT_FOUND when the stored file is gone', async () => {
    const t = createTest();
    const owner = t.withIdentity(OWNER);
    const storageId = await storeFile(t, PDF);
    await owner.mutation(api.settings.mutations.setResume, { storageId, fileName: 'resume.pdf' });
    await t.run((ctx) => ctx.storage.delete(storageId));

    const result = await owner.query(api.settings.queries.resumeFileUrl, {});

    expect(result).toEqual({ ok: false, error: 'NOT_FOUND' });
  });

  it('rejects signed-out callers', async () => {
    const t = createTest();

    const result = await t.query(api.settings.queries.resumeFileUrl, {});

    expect(result).toEqual({ ok: false, error: 'UNAUTHENTICATED' });
  });
});
