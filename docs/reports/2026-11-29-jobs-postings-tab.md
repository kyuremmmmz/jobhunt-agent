# Jobs page "New postings" tab — report

**Summary:** `/jobs` now opens on a **New postings** tab showing the real
freehire postings, newest first, 25 at a time with infinite scroll. Search,
location, and "Remote only" filter them. Each card has an **Apply ↗** link.
The Matches and Saved tabs are unchanged and still marked as demo.

## Files

```text
convex/jobPostings/
├── model.ts              + jobPostingCard validator, JobPostingCard / JobPostingCardPage aliases
├── mappers.ts            new: toJobPostingCard
├── queries.ts            new: list (paginated, public, signed-in only)
└── jobPostings.test.ts   + 3 list tests
AGENTS.md                 rule 8: exception for paginated queries

src/entities/job/
├── model/types.ts        + JobPosting, JobPostingWorkMode, JobPostingsStatus, JobPostingsState
├── config/postings.ts    new: POSTINGS_PAGE_SIZE = 25
├── hooks/useJobPostings.ts  new: usePaginatedQuery, skipped until signed in
├── lib/formatPostedAgo.ts   new: "just now" / "5m ago" / "3h ago" / "2d ago" (+ 5 tests)
└── index.ts              exports the above

src/views/jobs/
├── lib/filterPostings.ts      new: keyword, location, remote rule (+ 4 tests)
├── lib/formatLoadedCount.ts   new: "25+" / "71"
├── lib/initialTab.ts          new: ?match= → Matches, else New postings (+ 4 tests with the count)
├── lib/filterJobs.ts          JobsTab gains 'postings'
├── lib/describeSentinel.ts    new: button / end text per pagination status (+ 4 tests)
├── model/types.ts             new: SentinelButton, SentinelView
├── hooks/useJobsBrowser.ts    postings state, string counts, isDemo per tab
├── hooks/useInfiniteScroll.ts new: IntersectionObserver sentinel
├── ui/JobPostingCard.tsx      new
├── ui/JobPostingsList.tsx     new: placeholders, empty states, sentinel
├── ui/JobsBrowser.tsx         postings tab vs. matches view
├── ui/JobsToolbar.tsx         New postings tab, Demo tag here, sort hidden on postings
├── ui/JobsSearchBar.tsx       "Eligible only" hidden on postings
└── ui/JobsPage.tsx            Demo tag removed from the header
```

## Most important code

### `convex/jobPostings/queries.ts:14` — who can read, and how pages are cut

```ts
handler: async (ctx, { paginationOpts }): Promise<JobPostingCardPage> => {
  const owner = await getOwner(ctx);
  if (!owner) return EMPTY_PAGE;

  const result = await ctx.db
    .query('jobPostings')
    .withIndex('by_postedAt')
    .order('desc')
    .paginate(paginationOpts);
```

Signed out → an empty, finished page, so no rows leak and the client never
loops. This is the one query that returns the raw page instead of a `Result`
(`usePaginatedQuery` requires it). AGENTS.md rule 8 now records that exception.

### `src/views/jobs/lib/filterPostings.ts:15` — the remote rule

```ts
function isRemote(posting: JobPosting): boolean {
  if (posting.workMode !== null) return posting.workMode === 'remote';
  return includes(posting.location, 'remote');
}
```

44 of 71 live postings have no work mode, so the location text is the
fallback. A known mode wins: an `onsite` posting in "Remote office, Berlin"
is not remote.

### `src/views/jobs/hooks/useInfiniteScroll.ts:21` — when the next page loads

```ts
const observer = new IntersectionObserver(
  (entries) => {
    const isVisible = entries.some((entry) => entry.isIntersecting);
    if (isVisible && latest.current.canLoadMore) latest.current.onLoadMore();
  },
  { rootMargin: ROOT_MARGIN },
);
```

It fires when the sentinel comes within 400px of the screen. Under it, one
**Load more** button stays mounted while the next page loads (label becomes
"Loading more…", `aria-disabled`), so keyboard and screen-reader focus isn't
lost. That was the final reviewer's one Important finding. If a filter hides
most cards, the sentinel stays in view: one page loads, then it stops, and the
**Load more** button takes over. It never pulls the whole table.

### `src/views/jobs/ui/JobPostingCard.tsx:40` — the outbound link

```tsx
<a
  href={posting.applyUrl}
  target="_blank"
  rel="noopener noreferrer"
  aria-label={`Apply to ${posting.title} at ${posting.company}`}
/>
```

`applyUrl` is http(s)-only from ingestion, and `noopener noreferrer` keeps the
job site from touching this tab.

## Verified

- `npm test` → 80/80 (20 new)
- Final review (fresh reviewer, whole branch): 0 Critical, 1 Important (focus on Load more), fixed test-first
- `npx tsc --noEmit` → only the old `.next/` errors
- `npx eslint src/views/jobs src/entities/job` → clean
- Next dev MCP: `compile_route /jobs` → no issues; `get_errors` → none
- `npx convex run jobPostings/queries:list` on dev, with a test identity →
  real postings, newest first, card shape, `isDone: false`; without an identity
  → `{ page: [], isDone: true }`
- **Not checked in a browser:** browser tooling is blocked here.

## For you

- Open `/jobs` signed in and check:
  - It opens on New postings with real cards and a `25+` count.
  - Scrolling loads more.
  - A keyword that matches nothing shows the filtered-empty text and a Load more button.
  - Apply opens a new tab.
  - `/jobs?match=m2` opens All matches with the Demo tag.
- Search only covers loaded postings. Searching everything needs a Convex
  search index (later round).
- Branch is stacked on PR #2; rebase onto `main` once #2 merges.
