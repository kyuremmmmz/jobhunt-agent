# Mock data removed, shared skeleton and error page — report

**Summary:** No page shows fake data anymore. Jobs → Matches / Saved and
Applications read the real Convex tables (both empty today, so they show empty
states). Settings starts blank. Every signed-in page has a shared loading
skeleton and a shared error page with **Try again**.

## Files

```text
convex/
├── jobMatches/model.ts          + jobMatchCard validator, JobMatchCard alias
├── jobMatches/mappers.ts        + toJobMatchCard (summary = first sentence of reasoning)
├── jobMatches/queries.ts        new: list (owner only, highest score first, max 100)
├── jobMatches/jobMatches.test.ts  + 3 list tests
├── applications/model.ts        + ApplicationId, TimelineEventDoc, ApplicationDetail aliases
├── applications/mappers.ts      + toApplicationDetail
├── applications/queries.ts      new: list (owner only, newest first, timeline newest first)
└── applications/applications.test.ts  new: 4 tests

src/shared/
├── ui/Skeleton.tsx              new: SkeletonBlock, CardListSkeleton, PageSkeleton
├── ui/DemoDataTag.tsx           deleted
├── model/queryState.ts          new: QueryResult, ConvexAuthState, QueryState
├── lib/toQueryState.ts          new: auth + Result → loading / error / ready (+ 5 tests)
└── config/demo.ts → time.ts     DEMO_TIME_ZONE → DISPLAY_TIME_ZONE

src/app/(workspace)/
├── loading.tsx                  new: PageSkeleton for every signed-in route
└── error.tsx                    new: "Something went wrong" + Try again + Go to dashboard

src/entities/job/hooks/useJobMatches.ts                 new
src/entities/application/hooks/useApplications.ts      new
src/views/jobs/          demoJobs.ts deleted; Matches/Saved real, with loading / error / empty
src/views/applications/  demoApplications.ts deleted; real list, loading / error / empty
src/views/settings/      demoSettings.ts → settingsOptions.ts, EMPTY_SETTINGS, honest footer
src/views/support/       FAQ "Demo data" → "Which changes are saved?"
```

## Most important code

### `convex/jobMatches/queries.ts:12` — matches are owner-only and bounded

```ts
const owner = await getOwner(ctx);
if (!owner) return err('UNAUTHENTICATED');

const matches = await ctx.db
  .query('jobMatches')
  .withIndex('by_ownerTokenIdentifier_and_matchScore', (q) => q.eq('ownerTokenIdentifier', owner))
  .order('desc')
  .take(LIST_LIMIT);
```

`convex/applications/queries.ts` follows the same shape, plus one bounded
timeline read per application (`take(50)`, newest first).

### `src/shared/lib/toQueryState.ts:7` — one rule for every page's loading state

```ts
if (auth.isLoading) return { status: 'loading' };
if (!auth.isAuthenticated) return { status: 'error' };
if (result === undefined) return { status: 'loading' };
if (!result.ok) return { status: 'error' };
return { status: 'ready', data: result.data };
```

A finished-but-failed Convex sign-in shows an error, not an endless skeleton.
Matches and Applications use it; the dashboard has the same rule in its own
mapper.

### `src/views/applications/hooks/useApplicationsPage.ts` — edits on real data

```ts
const loaded = remote.status === 'ready' ? remote.data : NO_APPLICATIONS;
// Edits aren't stored yet: they last for this visit, starting from the real list.
const [edited, setEdited] = useState<ApplicationDetail[] | null>(null);
const applications = edited ?? loaded;
```

Add, stage changes, and checklist ticks still work, but only for this visit.
The page says so as soon as you edit. Saving a match on the Jobs page works the
same way (`savedOverrides` on top of each match's real `saved` flag).

### `src/app/(workspace)/error.tsx` — the shared error page

Next 16 passes `error: unknown` and `retry()`. Retry re-renders the route; the
message shows only when the thrown value is an `Error`.

## The "71 postings at once" report

Temporary logging (now removed) showed infinite scroll working: 25 on load,
50 after the first scroll to the bottom, 71 after the second. The "71 with no
scrolling" came from **Fast Refresh** in dev: each file edit kept the page's
state (all 3 pages) in the open tab. A real reload starts at 25. Switching to
Matches and back also keeps what's loaded, by design.

## Verified

- `npm test` → 92/92 (12 new)
- `npx tsc --noEmit` → only the old `.next/` errors
- `npx eslint` on changed folders → clean (old errors remain in `src/components/ai-elements/code-block.tsx`, untouched)
- Next dev MCP `compile_route` → no issues on /jobs, /applications, /settings, /dashboard, /support
- `npx convex run jobMatches/queries:list` with an identity → `{ ok: true, data: [] }`;
  `applications/queries:list` signed out → `UNAUTHENTICATED`

## For you

- Saving a match, editing applications, and settings still don't persist.
  Wiring those mutations is the next round.
- The dashboard's zeros are real: 0 matches and 0 applications in the dev
  database. Say if you want postings on the dashboard.
- Chat logs an unhandled `AbortError` in dev (`useAssistantChat.ts:34`); cause
  not found yet, not fixed.
