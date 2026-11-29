# Saving wired to Convex — report

**Summary:** Everything you change in the app now saves to Convex: saving a
match, adding an application, changing its stage, ticking its checklist,
your settings, and your resume file (Convex file storage). Changes show at
once and Convex corrects the screen if a save fails. The "lasts for this
visit" notes are gone.

## Files

```text
convex/
├── lib/result.ts                 error codes + NOT_FOUND, INVALID_FILE, INVALID_INPUT
├── jobMatches/mutations.ts       + setSaved (owner check)
├── applications/mutations.ts     new: create, setStage, setChecklistItemDone (+ timeline events)
├── applications/model.ts         + ApplicationStage alias
├── settings/                     new feature: model, mappers, queries (get), mutations
│                                 (save, generateResumeUploadUrl, setResume) + 9 tests
├── schema.ts                     + settings table (one row per owner)
└── */…test.ts                    + 3 setSaved, 9 application-mutation tests

src/shared/
├── config/applicationStages.ts   new: STAGE_LABELS (app + Convex timeline text)
├── lib/settingsRules.ts          new: isValidSalary (form + Convex)
└── api/convex/index.ts           + JobMatchId, ApplicationId, StorageId aliases

src/entities/
├── job/hooks/useSetJobSaved.ts           new, optimistic (lib/withSavedFlag + 2 tests)
├── application/hooks/useApplicationMutations.ts  new, optimistic stage + checklist
│                                         (lib/applyApplicationChange + 3 tests)
├── application/lib/stage.ts              labels from STAGE_LABELS; one field per line
└── settings/                             new entity: types, useSettings, useSettingsMutations
                                          (upload flow), lib/resumeContentType (+ 3 tests)

src/views/
├── jobs/hooks/useJobsBrowser.ts          toggleSaved → Convex (session overrides removed)
├── applications/hooks/useApplicationsPage.ts  mutations + "couldn't save" banner;
│                                         lib/applicationChanges.ts deleted (now server-side)
├── settings/                             form loads/saves Convex; resume upload status;
│                                         loading / error states; model/types: form states only
└── support/config/supportTopics.ts       FAQ: everything is saved
```

## Most important code

### `convex/settings/mutations.ts` — `setResume`: only real resumes, old file cleaned up

```ts
if (!(await isResumeFile(ctx, storageId))) {
  await ctx.storage.delete(storageId);
  return err('INVALID_FILE');
}
...
if (existing.resume && existing.resume.storageId !== storageId) {
  await ctx.storage.delete(existing.resume.storageId);
}
```

`isResumeFile` reads the file's metadata from `_storage` and accepts only
PDF / DOC / DOCX up to 5 MB. A rejected upload is deleted, and the old resume
survives it. The client never sees a storage id.

### `convex/applications/mutations.ts` — every change checks the owner first

```ts
const application = await ownedApplication(ctx, owner, applicationId);
if (!application) return err('NOT_FOUND');
```

"Missing" and "someone else's" return the same error, so nothing leaks.
`setStage` writes the "Status changed to …" timeline event in the same
mutation and stamps the applied date only the first time.

### `src/entities/application/hooks/useApplicationMutations.ts` — instant, then confirmed

```ts
useMutation(api.applications.mutations.setChecklistItemDone).withOptimisticUpdate((store, args) => {
  const current = store.getQuery(api.applications.queries.list, LIST_ARGS);
  if (current === undefined) return;
  const next = withChecklistItemDone(current, args.applicationId, args.itemId, args.done);
  store.setQuery(api.applications.queries.list, LIST_ARGS, next);
});
```

The checkbox and stage flip before the server answers, so a quick
double-click lands where you expect. This was the reviewer's Important
finding. Saving a match works the same way.

### `src/views/settings/hooks/useSettingsForm.ts` — draft over saved values

```ts
const saved = remote.status === 'ready' ? (remote.data ?? EMPTY_SETTINGS) : EMPTY_SETTINGS;
const [draft, setDraft] = useState<Settings | null>(null);
const values: Settings = { ...(draft ?? saved), resume: saved.resume };
```

What's on screen is Convex's copy until you edit. **Save** sends the draft
and clears it. **Discard** just clears it. The resume always comes from
Convex because it uploads on its own, separate from Save.

## Verified

- `npm test` → 122/122 (28 new this round)
- `npx tsc --noEmit` → only the old `.next/` errors; eslint 0 problems on changed folders
- `npx convex dev --once` → deployed, `settings.by_ownerTokenIdentifier` index added
- Next dev MCP `compile_route` → no issues on /jobs, /applications, /settings, /support
- Fresh reviewer, whole branch: 0 Critical, 1 Important (no optimistic
  updates → double-click lands wrong), fixed test-first
- **Not run live:** the upload against dev storage. It would leave a test row
  and file behind with no way to remove them from the CLI. Check it in the
  browser (below).

## For you

- In the browser:
  - Upload your resume in Settings (PDF or Word), then reload: it should still be there.
  - Save the profile and reload.
  - Add an application, change its stage, then reload: the timeline should show the change.
- Deferred (minor):
  - A failed "Add application" closes the dialog and loses what you typed.
  - A failed save/unsave of a match just flips back, with no message.
  - An upload whose `setResume` never runs leaves an orphan file, and size is only checked after upload.
  - `RESUME_MAX_BYTES` and the blank defaults are defined twice (app + Convex).
  - Fields stay editable while Settings saves, and typing during that moment is dropped.
  - `setResume` trusts any storage id. Fine while sign-up is owner-only; a
    pending-uploads table would close it if sign-up ever opens.
