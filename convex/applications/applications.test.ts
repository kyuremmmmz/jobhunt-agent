// @vitest-environment edge-runtime
/// <reference types="vite/client" />
import { convexTest } from 'convex-test';
import { describe, expect, it } from 'vitest';
import { api } from '../_generated/api';
import schema from '../schema';
import type { ApplicationId } from './model';

const modules = import.meta.glob('/convex/**/*.*s');

type TestConvex = ReturnType<typeof convexTest>;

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
    const t = convexTest(schema, modules);

    await expect(t.query(api.applications.queries.list, {})).resolves.toEqual({
      ok: false,
      error: 'UNAUTHENTICATED',
    });
  });

  it("returns only the owner's applications, newest first", async () => {
    const t = convexTest(schema, modules);
    await seedApplication(t, 'owner', 'First');
    await seedApplication(t, 'owner', 'Second');
    await seedApplication(t, 'other', 'Not mine');

    const result = await t.withIdentity({ tokenIdentifier: 'owner' }).query(api.applications.queries.list, {});

    if (!result.ok) throw new Error(result.error);
    expect(result.data.map((application) => application.role)).toEqual(['Second', 'First']);
  });

  it('attaches each application its own timeline', async () => {
    const t = convexTest(schema, modules);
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
    const t = convexTest(schema, modules);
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
