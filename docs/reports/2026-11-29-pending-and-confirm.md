# Pending states and confirm dialogs — report

**Summary:** Every change now shows it's running ("Saving…", "Updating…",
"Deleting…", "Uploading…", "Adding…"), and the bigger ones ask first. Confirm
dialogs stay open while the change runs, close only once it succeeded, and
show the error inside if it failed.

## What asks first

| Action | Dialog | Pending label |
|---|---|---|
| Delete application | "Delete this application?" | Deleting… |
| Remove match | "Remove this match?" | Removing… |
| Remove resume | "Remove your resume?" | Removing… |
| Change application status | "Change status to interviewing?" | Updating… |
| Replace resume (when one exists) | "Replace your resume?" (names both files) | Uploading… |
| Discard Settings changes | "Discard your changes?" | — |
| Save Settings (after validation passes) | "Save your profile?" | Saving… |

No dialog, but a pending state:
- **Save match:** the bookmark becomes a spinner, and a failure shows a banner.
- **Checklist tick:** the item is disabled with a spinner while it saves.
- **Add application:** the button says "Adding…", the dialog stays open, and a
  failure keeps what you typed.
- **First resume upload:** "Uploading…".

## Files

```text
src/shared/
├── hooks/useAsyncAction.ts      new: idle → pending → failed for one change
├── ui/PendingLabel.tsx          new: spinner + "Saving…" text inside a button
├── ui/ConfirmDialog.tsx         new: ask → run → close on success / error inside
└── ui/ConfirmDeleteDialog.tsx   now built on ConfirmDialog; awaits the delete
src/entities/
├── job/hooks/useSetJobSaved.ts       resolves to success
├── job/hooks/useRemoveJobMatch.ts    no longer optimistic (dialog shows Removing…)
├── application/hooks/useApplicationMutations.ts  delete no longer optimistic
└── */lib/apply*Change.ts             withoutMatch / withoutApplication removed (unused now)
src/features/add-application/    dialog waits for the save: Adding…, error, keeps input
src/views/applications/
├── ui/ChangeStatusControl.tsx   new: status menu + confirm
├── ui/PrepChecklist.tsx         disabled + spinner per item while saving
└── hooks/useApplicationsPage.ts setStage / remove / add resolve to success; isSavingItem
src/views/jobs/                  SaveJobButton spinner; saveFailed banner; isSaving
src/views/settings/
├── hooks/useSettingsForm.ts     requestSave → confirmSave; pickResume → confirmReplace; discard
├── ui/SettingsFooter.tsx        Discard + Save confirm dialogs
└── ui/ResumeRow.tsx             Replace confirm, Remove confirm, Uploading…
```

## Most important code

### `src/shared/ui/ConfirmDialog.tsx` — one pattern for every confirm

```tsx
function changeOpen(nextOpen: boolean) {
  if (action.isPending) return;
  if (!nextOpen) action.reset();
  onOpenChange(nextOpen);
}

async function confirm() {
  const succeeded = await action.run(onConfirm);
  if (succeeded) onOpenChange(false);
}
```

You can't close it mid-change (no half-done state). It closes only on
success, and a failure keeps it open with the error. Every action passed in
resolves to `true` or `false`, never throws.

### Deletes are no longer optimistic

The delete button lives inside the item it deletes. If the item vanished at
once, the dialog would vanish with it and "Deleting…" would never show. So
deletes now wait for Convex. Saving a match, stage changes, and checklist
ticks stay instant (optimistic) and show a spinner on top.

### `src/views/settings/hooks/useSettingsForm.ts` — save asks only when valid

```ts
function requestSave() {
  const nextErrors = validateSettings(values);
  setErrors(nextErrors);
  if (hasErrors(nextErrors)) {
    setSaveState('invalid');
    return;
  }
  setSaveConfirmOpen(true);
}
```

Invalid input shows field errors right away. The dialog only asks about a
save that can actually succeed.

## Verified

- `npm test` → 130/130 (2 tests removed with the unused optimistic-delete helpers)
- `npx tsc --noEmit` → only the old `.next/` errors; eslint: only the old `ai-elements` errors
- Next dev MCP `compile_route` → no issues on /jobs, /applications, /settings
- Not checked in a browser.

## For you

In the browser:
- Change a status: the dialog shows "Updating…", then closes.
- Delete an application: you see "Deleting…".
- Add an application: the button says "Adding…".
- Save Settings: it asks first, then "Saving…".
- Replace your resume: it asks first, naming both files.
- Untick a checklist item: a spinner shows while it saves.
