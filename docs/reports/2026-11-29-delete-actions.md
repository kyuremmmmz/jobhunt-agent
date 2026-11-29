# Delete for applications, matches, and the resume — report

**Summary:** You can now delete an application, remove a job match, and
remove your resume file. Each one asks first in a confirm dialog, disappears
from the screen at once, and is put back by Convex if the delete fails (with
a message).

## Files

```text
convex/
├── applications/mutations.ts   + remove (deletes the application and its timeline in one mutation)
├── applications/model.ts       + removeApplicationArgs
├── jobMatches/mutations.ts     + remove
├── jobMatches/model.ts         + removeJobMatchArgs
├── settings/mutations.ts       + removeResume (deletes the file from storage, clears the profile)
└── */…test.ts                  + 8 tests (owner deletes, intruder gets NOT_FOUND, signed-out rejected)

src/shared/ui/ConfirmDeleteDialog.tsx        new: delete button that asks first
src/entities/job/
├── lib/applyMatchChange.ts                  renamed from withSavedFlag.ts; + withoutMatch (+1 test)
└── hooks/useRemoveJobMatch.ts               new, optimistic
src/entities/application/
├── lib/applyApplicationChange.ts            + withoutApplication (+1 test)
└── hooks/useApplicationMutations.ts         + remove, optimistic
src/entities/settings/hooks/useSettingsMutations.ts  + removeResume
src/views/applications/ui/DeleteApplicationButton.tsx  new; in detail panel + mobile card
src/views/jobs/ui/RemoveMatchButton.tsx               new; in detail panel + mobile expanded card
src/views/jobs/hooks/useJobsBrowser.ts                + removeMatch, removeFailed banner
src/views/settings/                                   Remove next to Replace; removing / removeFailed states
```

## Most important code

### `convex/applications/mutations.ts` — delete the application and everything hanging off it

```ts
const application = await ownedApplication(ctx, owner, applicationId);
if (!application) return err('NOT_FOUND');

await deleteTimeline(ctx, applicationId);
await ctx.db.delete('applications', applicationId);
```

Owner check first, as with every other change. The timeline is deleted in
batches of 100 in the same mutation, so no orphan events stay behind.

### `convex/settings/mutations.ts` — `removeResume`

```ts
const existing = await ownSettings(ctx, owner);
if (!existing?.resume) return ok(null);

await ctx.storage.delete(existing.resume.storageId);
await ctx.db.patch('settings', existing._id, { resume: null });
```

The file leaves storage, not just the profile. Removing when there's nothing
to remove is fine.

### `src/shared/ui/ConfirmDeleteDialog.tsx` — never deletes on one click

One shared dialog for all three: what will be removed, **Cancel**, and the
destructive action. The trigger names the item for screen readers
("Delete: Frontend Engineer at Acme").

## Verified

- `npm test` → 132/132 (10 new)
- `npx tsc --noEmit` → only the old `.next/` errors; eslint 0 problems on changed folders
- `npx convex dev --once` → deployed
- Next dev MCP `compile_route` → no issues on /jobs, /applications, /settings
- Not checked in a browser.

## For you

- In the browser:
  - Add an application and delete it.
  - Upload a resume and remove it; it should stay gone after a reload.
  - Removing a match needs a saved match from the assistant first.
- Deleting is permanent: there is no undo or trash.
