# Jobs Page "New postings" Tab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/jobs` opens on a "New postings" tab that shows real `jobPostings` rows, newest first, with paginated infinite scroll.

**Architecture:** A public paginated Convex query (`jobPostings/queries.list`) returns card-shaped rows. The `job` entity wraps it in `useJobPostings` (`usePaginatedQuery`, skipped until signed in). The Jobs view adds a tab, filters loaded postings on the client, and loads the next page when a sentinel scrolls into view.

**Tech Stack:** Convex (`paginationOptsValidator`, `paginationResultValidator`, `usePaginatedQuery`), Next.js 16 App Router, React, Vitest + convex-test.

**Spec:** `docs/superpowers/specs/2026-11-29-jobs-postings-tab-design.md`

## Global Constraints

- Page size `25` (`POSTINGS_PAGE_SIZE`), sentinel `rootMargin: '400px'`.
- Signed out: the query returns `{ page: [], isDone: true, continueCursor: '' }` and never reads rows.
- Query orders by index `by_postedAt`, `.order('desc')`, and passes `paginationOpts` to `.paginate()` unchanged.
- Readability (owner rule): one field per line in validators/objects; every param/return type is a named alias; no `Doc<>`, `Id<>`, `Infer<>`, `PaginationResult<>` outside a `model.ts` alias declaration.
- FSD: `use*` hooks go in `hooks/`, types in `model/`, pure functions in `lib/`. Slices import `@/shared/api/convex`, never `convex/_generated`.
- Copy, exact:
  - Tab labels: `New postings`, `All matches`, `Saved`
  - Empty: `No postings yet. New ones arrive every 6 hours.`
  - Filtered empty: `No loaded postings match these filters.`
  - Loading more: `Loading more…`
  - End: `That's everything from the last 30 days.`
  - Button: `Load more`
  - Link: `Apply` with an external-link icon, `target="_blank" rel="noopener noreferrer"`
- Every task that changes code ends with the code report rule (global agent rules): the final task writes `docs/reports/2026-11-29-jobs-postings-tab.md`.

## Review Focus

1. **Remote only with a null `workMode`**: a posting with `workMode: null` and location `"Remote, United Kingdom"` should pass; one with `workMode: 'onsite'` and location `"Remote office, Berlin"` should not. Tested in Task 3.
2. **Signed-out reader**: no rows, no throw, and `isDone: true`, so the client never loops. Tested in Task 1.
3. **Second page overlap**: page 2 continues after page 1 with no repeated ids. Tested in Task 1.
4. **Filters hide everything while more pages exist**: shows the filtered-empty text plus the `Load more` button, and doesn't chain-load. Checked by hand in Task 4, Step 6.
5. **Deep link `?match=m2`** still opens the Matches tab with that match selected. Tested in Task 3 (`initialTab`).

---

### Task 1: Paginated `list` query

**Files:**
- Modify: `convex/jobPostings/model.ts`
- Create: `convex/jobPostings/mappers.ts`
- Create: `convex/jobPostings/queries.ts`
- Modify: `convex/jobPostings/jobPostings.test.ts`
- Modify: `AGENTS.md` (Convex rule 8)

**Interfaces:**
- Produces, in `model.ts`:

```ts
export const jobPostingCard = v.object({
  id: v.id('jobPostings'),
  title: v.string(),
  company: v.string(),
  location: nullableString,
  workMode,
  skills: v.array(v.string()),
  applyUrl: v.string(),
  postedAt: v.number(),
});

export type JobPostingCard = Infer<typeof jobPostingCard>;
export type JobPostingCardPage = PaginationResult<JobPostingCard>;   // type import from 'convex/server'
```

- Produces, in `mappers.ts`: `toJobPostingCard(doc: JobPostingDoc): JobPostingCard`
- Produces, in `queries.ts`: `list` (public query), callable as `api.jobPostings.queries.list`

```text
args:    { paginationOpts: paginationOptsValidator }
returns: paginationResultValidator(jobPostingCard)
handler → JobPostingCardPage
```

- [ ] **Step 1: Write the failing tests** in `jobPostings.test.ts`, new `describe('list')`. Seed rows with `t.run((ctx) => ctx.db.insert('jobPostings', ...))` using the file's existing posting helper and distinct `postedAt` values.

```ts
it('returns an empty, finished page when signed out', async () => {
  // seed 2 rows
  const page = await t.query(api.jobPostings.queries.list, { paginationOpts: { numItems: 25, cursor: null } });
  expect(page.page).toEqual([]);
  expect(page.isDone).toBe(true);
});

it('returns newest first, mapped to the card shape', async () => {
  // seed postedAt = NOW - 2h, NOW - 1h, NOW - 3h
  const page = await asOwner.query(api.jobPostings.queries.list, { paginationOpts: { numItems: 25, cursor: null } });
  expect(page.page.map((p) => p.postedAt)).toEqual([NOW - 1h, NOW - 2h, NOW - 3h]);
  expect(Object.keys(page.page[0]).sort()).toEqual(
    ['applyUrl', 'company', 'id', 'location', 'postedAt', 'skills', 'title', 'workMode'],
  );
});

it('continues from the cursor with no overlap', async () => {
  // seed 3 rows; numItems 2 → then cursor = first.continueCursor
  expect(first.page).toHaveLength(2);
  expect(first.isDone).toBe(false);
  expect(second.page).toHaveLength(1);
  expect(new Set([...firstIds, ...secondIds]).size).toBe(3);
});
```

- [ ] **Step 2: Run and confirm failure**
  Run: `npx vitest run convex/jobPostings`
  Expected: FAIL. `api.jobPostings.queries` does not exist.

- [ ] **Step 3: Add `jobPostingCard` and the two aliases to `model.ts`; `toJobPostingCard` to `mappers.ts`; `list` to `queries.ts`.**
  Handler: `getOwner(ctx)`; null → return the empty finished page (a named constant `EMPTY_PAGE: JobPostingCardPage`). Otherwise read `by_postedAt`, `.order('desc')`, `.paginate(paginationOpts)`, then return `{ ...result, page: result.page.map(toJobPostingCard) }`.

- [ ] **Step 4: Regenerate types and run the tests**
  Run: `npx convex dev --once && npx vitest run convex/jobPostings`
  Expected: PASS, with all earlier jobPostings tests still green.

- [ ] **Step 5: Record the rule 8 exception in AGENTS.md.** Append to rule 8:

```markdown
   Exception: a paginated query (read by `usePaginatedQuery`) returns the raw
   `paginationResultValidator(item)` shape, because the hook requires it. Signed-out
   callers get an empty, finished page; the client skips the query until signed in.
```

- [ ] **Step 6: Commit**

```bash
git add convex/jobPostings AGENTS.md convex/_generated
git commit -m "feat(convex): paginated jobPostings list query"
```

---

### Task 2: `job` entity: type, hook, "posted ago"

**Files:**
- Modify: `src/entities/job/model/types.ts`
- Create: `src/entities/job/lib/formatPostedAgo.ts`
- Create: `src/entities/job/lib/formatPostedAgo.test.ts`
- Create: `src/entities/job/hooks/useJobPostings.ts`
- Create: `src/entities/job/config/postings.ts`
- Modify: `src/entities/job/index.ts`

**Interfaces:**
- Consumes: `api.jobPostings.queries.list` (Task 1) via `@/shared/api/convex`
- Produces, in `model/types.ts`:

```ts
// Mirrors jobPostingCard in convex/jobPostings/model.ts.
export type JobPostingWorkMode = 'remote' | 'hybrid' | 'onsite' | null;

export type JobPosting = {
  id: string;
  title: string;
  company: string;
  location: string | null;
  workMode: JobPostingWorkMode;
  skills: string[];
  applyUrl: string;
  postedAt: number;
};

export type JobPostingsStatus = 'LoadingFirstPage' | 'CanLoadMore' | 'LoadingMore' | 'Exhausted';

export type JobPostingsState = {
  postings: JobPosting[];
  status: JobPostingsStatus;
  loadMore: () => void;
};
```

- Produces: `formatPostedAgo(postedAt: number, now: number): string`
- Produces: `useJobPostings(): JobPostingsState`, plus the constant `POSTINGS_PAGE_SIZE = 25` (in `src/entities/job/config/postings.ts`)
- Exports from `index.ts`: `JobPosting`, `JobPostingWorkMode`, `JobPostingsStatus`, `JobPostingsState`, `formatPostedAgo`, `useJobPostings`, `POSTINGS_PAGE_SIZE`

- [ ] **Step 1: Write the failing test** `formatPostedAgo.test.ts`

```ts
const NOW = Date.UTC(2026, 10, 29, 12);
expect(formatPostedAgo(NOW - 30_000, NOW)).toBe('just now');      // < 1 min
expect(formatPostedAgo(NOW - 5 * MIN, NOW)).toBe('5m ago');
expect(formatPostedAgo(NOW - 3 * HOUR, NOW)).toBe('3h ago');
expect(formatPostedAgo(NOW - 2 * DAY, NOW)).toBe('2d ago');
expect(formatPostedAgo(NOW + 5 * MIN, NOW)).toBe('just now');      // clock skew: future → just now
```

- [ ] **Step 2: Run and confirm failure**
  Run: `npx vitest run src/entities/job`
  Expected: FAIL, module not found.

- [ ] **Step 3: Implement `formatPostedAgo`** (floor each unit).

- [ ] **Step 4: Run** `npx vitest run src/entities/job`. Expected: PASS.

- [ ] **Step 5: Implement `useJobPostings`.**
  `useConvexAuth()`; args are `{}` when `isAuthenticated`, otherwise `'skip'`. Call `usePaginatedQuery(api.jobPostings.queries.list, args, { initialNumItems: POSTINGS_PAGE_SIZE })`. Return `{ postings: results, status, loadMore: () => loadMore(POSTINGS_PAGE_SIZE) }`. Export the types and functions from `index.ts`.

- [ ] **Step 6: Typecheck**
  Run: `npx tsc --noEmit 2>&1 | grep -v '^\.next/'`
  Expected: no output.

- [ ] **Step 7: Commit**

```bash
git add src/entities/job
git commit -m "feat(job): useJobPostings and formatPostedAgo"
```

---

### Task 3: Jobs view logic: tab, filters, counts

**Files:**
- Create: `src/views/jobs/lib/filterPostings.ts`
- Create: `src/views/jobs/lib/filterPostings.test.ts`
- Create: `src/views/jobs/lib/formatLoadedCount.ts`
- Create: `src/views/jobs/lib/initialTab.ts`
- Create: `src/views/jobs/lib/jobsBrowserLib.test.ts` (tests for `formatLoadedCount` and `initialTab`)
- Modify: `src/views/jobs/lib/filterJobs.ts` (`JobsTab` gains `'postings'`)
- Modify: `src/views/jobs/hooks/useJobsBrowser.ts`

**Interfaces:**
- Consumes: `JobPosting`, `useJobPostings`, `JobPostingsStatus` (Task 2)
- Produces:

```ts
// filterJobs.ts
export type JobsTab = 'postings' | 'all' | 'saved';

// filterPostings.ts
export type PostingsCriteria = {
  query: string;
  location: string;
  remoteOnly: boolean;
};
export function filterPostings(postings: JobPosting[], criteria: PostingsCriteria): JobPosting[];

// formatLoadedCount.ts
export function formatLoadedCount(count: number, isComplete: boolean): string;   // 25,false → "25+"; 71,true → "71"

// initialTab.ts
export function initialTab(initialMatchId: string | null): JobsTab;   // id → 'all'; null → 'postings'
```

- `useJobsBrowser` return gains these fields (the existing ones stay):

```ts
postings: {
  visible: JobPosting[];       // filterPostings over loaded postings, order kept (newest first)
  loadedCount: number;
  status: JobPostingsStatus;
  loadMore: () => void;
};
counts: Record<JobsTab, string>;   // postings uses formatLoadedCount; others String(n)
isDemo: boolean;                   // true unless tab === 'postings'
```

- [ ] **Step 1: Write the failing tests**

```ts
// filterPostings.test.ts — posting(overrides) helper builds a JobPosting
it('matches keyword against title, company, and skills, case-insensitive');
  // query 'VUE' finds a posting whose skills include 'vue'
it('matches location text');
  // location 'cyprus' keeps location 'Cyprus', drops 'Remote, United Kingdom'
it('remote only keeps workMode remote, or a null workMode with "remote" in location');
  // keeps { workMode: 'remote', location: 'Berlin' }
  // keeps { workMode: null, location: 'Remote, United Kingdom' }
  // drops { workMode: 'onsite', location: 'Remote office, Berlin' }
  // drops { workMode: null, location: null }
it('keeps the input order');

// jobsBrowserLib.test.ts
expect(formatLoadedCount(25, false)).toBe('25+');
expect(formatLoadedCount(71, true)).toBe('71');
expect(formatLoadedCount(0, true)).toBe('0');
expect(initialTab('m2')).toBe('all');
expect(initialTab(null)).toBe('postings');
```

- [ ] **Step 2: Run and confirm failure**
  Run: `npx vitest run src/views/jobs`
  Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `filterPostings`, `formatLoadedCount`, `initialTab`; add `'postings'` to `JobsTab`.**
  The remote rule: `workMode === 'remote' || (workMode === null && location contains "remote")`. An explicit non-remote `workMode` wins over location text.

- [ ] **Step 4: Run** `npx vitest run src/views/jobs`. Expected: PASS.

- [ ] **Step 5: Wire `useJobsBrowser`.**
  - Tab starts at `initialTab(initialMatchId)`.
  - Call `useJobPostings()`.
  - Build `postings` and `counts` as in Interfaces; `isComplete` is `status === 'Exhausted'`.
  - Return `isDemo` per Interfaces.
  - `filterJobs` ignores `'postings'`; matches still use `tab === 'saved'`.

- [ ] **Step 6: Typecheck.** Run `npx tsc --noEmit 2>&1 | grep -v '^\.next/'`. Expected: only errors in the UI files Task 4 updates (`JobsToolbar` TABS typing), or none.

- [ ] **Step 7: Commit**

```bash
git add src/views/jobs/lib src/views/jobs/hooks
git commit -m "feat(jobs): postings tab state and filters"
```

---

### Task 4: Postings UI and infinite scroll

**Files:**
- Create: `src/views/jobs/hooks/useInfiniteScroll.ts`
- Create: `src/views/jobs/ui/JobPostingCard.tsx`
- Create: `src/views/jobs/ui/JobPostingsList.tsx`
- Modify: `src/views/jobs/ui/JobsToolbar.tsx`
- Modify: `src/views/jobs/ui/JobsSearchBar.tsx`
- Modify: `src/views/jobs/ui/JobsBrowser.tsx`
- Modify: `src/views/jobs/ui/JobsPage.tsx`
- Create: `docs/reports/2026-11-29-jobs-postings-tab.md`

**Interfaces:**
- Consumes: `useJobsBrowser` fields (Task 3); `JobPosting`, `formatPostedAgo` (Task 2)
- Produces:

```ts
// useInfiniteScroll.ts
type InfiniteScrollOptions = {
  canLoadMore: boolean;
  onLoadMore: () => void;
};
export function useInfiniteScroll(options: InfiniteScrollOptions): RefCallback<HTMLElement>;

// JobPostingCard.tsx
type JobPostingCardProps = {
  posting: JobPosting;
  now: number;
};

// JobPostingsList.tsx
type JobPostingsListProps = {
  postings: JobsBrowserState['postings'];
};
```

- [ ] **Step 1: `useInfiniteScroll`.** Returns a ref callback that observes the node with `IntersectionObserver` (`rootMargin: '400px'`). On an entry with `isIntersecting && canLoadMore`, it calls `onLoadMore`. Keep the latest options in a ref so the observer isn't rebuilt every render. Disconnect on node change and unmount. It fires only when the sentinel enters view, so a sentinel that stays visible loads one page and stops (spec: no chain-loading).

- [ ] **Step 2: `JobPostingCard`** (an `<li>`, same card shell as `JobMatchCard`: `rounded-card border bg-card shadow-card`, Building2 tile)
  - `<h3>`: `posting.title`
  - Meta line: `company · location ?? 'Location not listed' · formatPostedAgo(postedAt, now)`
  - Skill chips: the first 6 `skills`, same chip style as `SkillChips` `matched` tone, without the heading
  - Apply link, per Global Constraints, with `aria-label={`Apply to ${title} at ${company}`}`
  - No save button and no expand section

- [ ] **Step 3: `JobPostingsList`**
  - `const [now] = useState(() => Date.now())`, so the clock is read once per mount. `JobsPage`'s existing `<Suspense>` already wraps it.
  - `status === 'LoadingFirstPage'` → 3 placeholder `<li>` blocks (`aria-hidden`), plus `<p role="status" className="sr-only">Loading postings…</p>`
  - Loaded 0 and `Exhausted` → empty copy
  - Loaded > 0 but `visible` is empty → filtered-empty copy
  - Otherwise `<ul aria-label="New postings">` of `JobPostingCard`
  - Sentinel `<div ref={useInfiniteScroll(...)}>` after the list:
    - `CanLoadMore` → `Load more` button
    - `LoadingMore` → `Loading more…` (`role="status"`)
    - `Exhausted` with loaded > 0 → end copy

- [ ] **Step 4: Toolbar, search bar, browser, page**
  - `JobsToolbar` TABS: `postings` (`New postings`), then `all`, then `saved`. Hide the sort `Select` when `view.tab === 'postings'`. Render `<DemoDataTag />` beside the tabs when `isDemo` (new prop).
  - `JobsSearchBar`: new prop `showEligibleFilter: boolean`. When false, hide the "Eligible only" item and leave it out of the active-filter count.
  - `JobsBrowser`:
    - tab `postings` → `<JobPostingsList postings={jobs.postings} />` full width, with no `MatchDetailPanel`
    - other tabs → today's markup unchanged
    - `resultCount` follows the active tab
  - `JobsPage`: remove `actions={<DemoDataTag />}` from `PageHeader`; the toolbar shows the tag now.

- [ ] **Step 5: Static checks**
  Run: `npx tsc --noEmit 2>&1 | grep -v '^\.next/'; npx eslint src/views/jobs src/entities/job; npm test`
  Expected: no tsc output, 0 eslint errors, all tests pass.

- [ ] **Step 6: Browser check** (signed in, `npm run dev`, `/jobs`)
  - Opens on `New postings` with real cards, newest first. The count shows `25+`.
  - Scroll to the bottom: the next 25 load, and once everything is loaded the end copy shows.
  - Type a keyword that matches nothing: filtered-empty copy and a `Load more` button. No repeated loading.
  - `Apply` opens the posting in a new tab.
  - `/jobs?match=m2` opens `All matches` with m2 selected and the Demo tag visible.
  - Next dev overlay shows no blocking-route Insight for `/jobs`.

- [ ] **Step 7: Code report.** Write `docs/reports/2026-11-29-jobs-postings-tab.md` using the global template. Most important code: the `list` handler (auth + pagination), the remote rule in `filterPostings`, `useInfiniteScroll`, and the Apply link.

- [ ] **Step 8: Commit**

```bash
git add src/views/jobs docs/reports/2026-11-29-jobs-postings-tab.md
git commit -m "feat(jobs): New postings tab with infinite scroll"
```
