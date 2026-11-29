// @vitest-environment edge-runtime
/// <reference types="vite/client" />
import { convexTest } from 'convex-test';
import { describe, expect, it } from 'vitest';
import { api } from '../_generated/api';
import schema from '../schema';
import type { ApplicationId, ApplicationStage } from './model';

const modules = import.meta.glob('/convex/**/*.*s');

function createTest() {
  return convexTest(schema, modules);
}

type TestConvex = ReturnType<typeof createTest>;

async function seedApplication(t: TestConvex, owner: string, role: string): Promise<ApplicationId> {
  return t.run((ctx) =>
    ctx.db.insert('applications', {
      ownerTokenIdentifier: owner,
      role,
      company: 'Acme',
      stage: 'APPLIED',
      appliedAt: '2026-11-20T09:00:00+08:00',
      nextAction: null,
      interview: null,
      checklist: [],
    }),
  );
}

describe('applications.list', () => {
  it('rejects signed-out readers', async () => {
    const t = createTest();

    await expect(t.query(api.applications.queries.list, {})).resolves.toEqual({
      ok: false,
      error: 'UNAUTHENTICATED',
    });
  });

  it("returns only the owner's applications, newest first", async () => {
    const t = createTest();
    await seedApplication(t, 'owner', 'First');
    await seedApplication(t, 'owner', 'Second');
    await seedApplication(t, 'other', 'Not mine');

    const result = await t.withIdentity({ tokenIdentifier: 'owner' }).query(api.applications.queries.list, {});

    if (!result.ok) throw new Error(result.error);
    expect(result.data.map((application) => application.role)).toEqual(['Second', 'First']);
  });

  it('attaches each application its own timeline', async () => {
    const t = createTest();
    const id = await seedApplication(t, 'owner', 'Frontend');
    await t.run((ctx) =>
      ctx.db.insert('applicationTimelineEvents', {
        applicationId: id,
        label: 'Applied',
        at: '2026-11-20T09:00:00+08:00',
      }),
    );

    const result = await t.withIdentity({ tokenIdentifier: 'owner' }).query(api.applications.queries.list, {});

    if (!result.ok) throw new Error(result.error);
    expect(result.data[0].id).toBe(id);
    expect(result.data[0].timeline.map((event) => event.label)).toEqual(['Applied']);
  });

  it('orders each timeline newest first', async () => {
    const t = createTest();
    const id = await seedApplication(t, 'owner', 'Frontend');
    await t.run(async (ctx) => {
      await ctx.db.insert('applicationTimelineEvents', {
        applicationId: id,
        label: 'Applied',
        at: '2026-11-20T09:00:00+08:00',
      });
      await ctx.db.insert('applicationTimelineEvents', {
        applicationId: id,
        label: 'Screening call',
        at: '2026-11-24T10:00:00+08:00',
      });
    });

    const result = await t.withIdentity({ tokenIdentifier: 'owner' }).query(api.applications.queries.list, {});

    if (!result.ok) throw new Error(result.error);
    expect(result.data[0].timeline.map((event) => event.label)).toEqual(['Screening call', 'Applied']);
  });
});

const OWNER = { tokenIdentifier: 'owner' };
const INTRUDER = { tokenIdentifier: 'intruder' };

function readApplication(t: TestConvex, id: ApplicationId) {
  return t.run((ctx) => ctx.db.get(id));
}

function timelineLabels(t: TestConvex, id: ApplicationId): Promise<string[]> {
  return t.run(async (ctx) => {
    const events = await ctx.db
      .query('applicationTimelineEvents')
      .withIndex('by_applicationId', (q) => q.eq('applicationId', id))
      .order('desc')
      .take(50);
    return events.map((event) => event.label);
  });
}

async function createAs(t: TestConvex, stage: ApplicationStage): Promise<ApplicationId> {
  const result = await t.withIdentity(OWNER).mutation(api.applications.mutations.create, {
    role: 'Frontend Engineer',
    company: 'Acme',
    stage,
  });
  if (!result.ok) throw new Error(result.error);
  return result.data;
}

describe('applications.create', () => {
  it('rejects signed-out callers', async () => {
    const t = createTest();

    const result = await t.mutation(api.applications.mutations.create, {
      role: 'Frontend Engineer',
      company: 'Acme',
      stage: 'SAVED',
    });

    expect(result).toEqual({ ok: false, error: 'UNAUTHENTICATED' });
  });

  it('adds the application with an "Added to tracker" event', async () => {
    const t = createTest();

    const id = await createAs(t, 'SAVED');
    const row = await readApplication(t, id);

    expect(row).toMatchObject({
      ownerTokenIdentifier: 'owner',
      role: 'Frontend Engineer',
      company: 'Acme',
      stage: 'SAVED',
      appliedAt: null,
      checklist: [],
    });
    expect(await timelineLabels(t, id)).toEqual(['Added to tracker']);
  });

  it('stamps the applied date when added at an applied stage', async () => {
    const t = createTest();

    const row = await readApplication(t, await createAs(t, 'APPLIED'));

    expect(row?.appliedAt).not.toBeNull();
  });
});

describe('applications.setStage', () => {
  it('moves the stage and records it on the timeline', async () => {
    const t = createTest();
    const id = await createAs(t, 'SAVED');

    await t.withIdentity(OWNER).mutation(api.applications.mutations.setStage, {
      applicationId: id,
      stage: 'INTERVIEWING',
    });

    const row = await readApplication(t, id);
    expect(row?.stage).toBe('INTERVIEWING');
    expect(row?.appliedAt).not.toBeNull();
    expect(await timelineLabels(t, id)).toEqual(['Status changed to interviewing', 'Added to tracker']);
  });

  it('does nothing when the stage is unchanged', async () => {
    const t = createTest();
    const id = await createAs(t, 'SAVED');

    await t.withIdentity(OWNER).mutation(api.applications.mutations.setStage, {
      applicationId: id,
      stage: 'SAVED',
    });

    expect(await timelineLabels(t, id)).toEqual(['Added to tracker']);
  });

  it("refuses another owner's application as not found", async () => {
    const t = createTest();
    const id = await createAs(t, 'SAVED');

    const result = await t.withIdentity(INTRUDER).mutation(api.applications.mutations.setStage, {
      applicationId: id,
      stage: 'OFFER',
    });

    expect(result).toEqual({ ok: false, error: 'NOT_FOUND' });
    expect((await readApplication(t, id))?.stage).toBe('SAVED');
  });
});

describe('applications.setChecklistItemDone', () => {
  async function withChecklist(t: TestConvex): Promise<ApplicationId> {
    const id = await createAs(t, 'PREPARING');
    await t.run((ctx) =>
      ctx.db.patch('applications', id, {
        checklist: [
          { id: 'resume', label: 'Tailor resume', done: false },
          { id: 'cover', label: 'Write cover letter', done: false },
        ],
      }),
    );
    return id;
  }

  it('ticks one item and leaves the others', async () => {
    const t = createTest();
    const id = await withChecklist(t);

    await t.withIdentity(OWNER).mutation(api.applications.mutations.setChecklistItemDone, {
      applicationId: id,
      itemId: 'cover',
      done: true,
    });

    const row = await readApplication(t, id);
    expect(row?.checklist.map((item) => item.done)).toEqual([false, true]);
  });

  it('reports an unknown item as not found', async () => {
    const t = createTest();
    const id = await withChecklist(t);

    const result = await t.withIdentity(OWNER).mutation(api.applications.mutations.setChecklistItemDone, {
      applicationId: id,
      itemId: 'missing',
      done: true,
    });

    expect(result).toEqual({ ok: false, error: 'NOT_FOUND' });
  });

  it("refuses another owner's application as not found", async () => {
    const t = createTest();
    const id = await withChecklist(t);

    const result = await t.withIdentity(INTRUDER).mutation(api.applications.mutations.setChecklistItemDone, {
      applicationId: id,
      itemId: 'resume',
      done: true,
    });

    expect(result).toEqual({ ok: false, error: 'NOT_FOUND' });
  });
});

describe('applications.remove', () => {
  it('deletes the application and its timeline', async () => {
    const t = createTest();
    const id = await createAs(t, 'APPLIED');

    const result = await t.withIdentity(OWNER).mutation(api.applications.mutations.remove, { applicationId: id });

    expect(result).toEqual({ ok: true, data: null });
    expect(await readApplication(t, id)).toBeNull();
    expect(await timelineLabels(t, id)).toEqual([]);
  });

  it("refuses another owner's application as not found", async () => {
    const t = createTest();
    const id = await createAs(t, 'APPLIED');

    const result = await t.withIdentity(INTRUDER).mutation(api.applications.mutations.remove, { applicationId: id });

    expect(result).toEqual({ ok: false, error: 'NOT_FOUND' });
    expect(await readApplication(t, id)).not.toBeNull();
  });

  it('rejects signed-out callers', async () => {
    const t = createTest();
    const id = await createAs(t, 'APPLIED');

    const result = await t.mutation(api.applications.mutations.remove, { applicationId: id });

    expect(result).toEqual({ ok: false, error: 'UNAUTHENTICATED' });
  });
});
