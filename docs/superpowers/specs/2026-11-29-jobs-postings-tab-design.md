# Jobs page: "New postings" tab — design

Date: 2026-11-29 · Status: draft for approval · Size: small change (short design)

## Intent

The freehire cron (PR #2) fills `jobPostings` every 6 hours, but nothing in
the app shows it. The owner wants those postings on the Jobs page as real data.

## Goals

- `/jobs` opens on a **New postings** tab listing real postings, newest first.
- Paginated infinite scroll: 25 per page; the next page loads as the owner
  scrolls near the end of the list.
- The existing search bar works on postings: keyword (title, company, skills),
  location, and remote only.
- Each posting has an **Apply ↗** link that opens the original posting.

## Non-goals (this round)

- Scoring postings or showing a match % on them.
- Saving postings (needs an owner-scoped table; Saved stays demo for matches).
- A detail panel for postings.
- Making the Matches tab real (it stays demo, labeled as demo).

## Anti-goals

- Reading postings without sign-in.
- Unbounded reads: the query never loads the whole table.

## Approaches

- **A. New postings tab on `/jobs` (chosen by owner).** Real data now, and the
  match UI stays for when scoring exists.
- B. Replace the demo matches with postings. Less code, but it drops the score,
  eligibility, and detail panel. Rejected.
- C. A separate `/postings` route. Clean, but adds a nav item and leaves `/jobs`
  fake. Rejected.

Loading more:

- **Paginated infinite scroll with `usePaginatedQuery` (chosen by owner).**
  Native Convex cursors, and each page is its own subscription. Cost: it
  breaks the `Result` wrapper rule for this one query.
- A growing `limit` with **Load more** (first draft). Keeps `Result`, but
  re-reads every loaded row on each click and isn't infinite scroll. Rejected.

## Design

### Backend: `convex/jobPostings/queries.ts`

```text
list (public query)
  args:    { paginationOpts: paginationOptsValidator }   // passed to .paginate() unchanged
  returns: paginationResultValidator(jobPostingCard)
  getOwner → null → empty, finished page (no rows leak)
  read by_postedAt, order('desc'), paginate(paginationOpts)
  → { ...result, page: result.page.map(toJobPostingCard) }
```

**Rule 8 exception (owner asked for infinite scroll):** `usePaginatedQuery`
only accepts the raw `{ page, isDone, continueCursor }` shape, so paginated
queries return that instead of a `Result`. Signed-out callers get an empty,
finished page. The client never calls it signed out (see the hook below).
AGENTS.md rule 8 gets one line recording this exception.

`convex/jobPostings/model.ts` gains this validator and aliases:

```ts
jobPostingCard = v.object({
  id: v.id('jobPostings'),
  title: v.string(),
  company: v.string(),
  location: nullableString,
  workMode,
  skills: v.array(v.string()),
  applyUrl: v.string(),
  postedAt: v.number(),
})

type JobPostingCard = Infer<typeof jobPostingCard>
type JobPostingCardPage = PaginationResult<JobPostingCard>
```

`convex/jobPostings/mappers.ts` holds `toJobPostingCard(doc)`.

### Frontend

```text
src/entities/job/
├── model/types.ts           + JobPosting (mirrors JobPostingCard)
├── hooks/useJobPostings.ts  new: usePaginatedQuery(list, signed in ? {} : 'skip', { initialNumItems: 25 })
└── lib/formatPostedAgo.ts   new: (postedAt, now) → "3h ago"

src/views/jobs/
├── ui/JobsToolbar.tsx       tabs: New postings · Matches · Saved
├── ui/JobsBrowser.tsx       postings tab → postings list; other tabs → today's match list + panel
├── ui/JobPostingCard.tsx    new: title, company · location · posted ago, skills, Apply ↗
├── ui/JobPostingsList.tsx   new: list + loading / empty states + scroll sentinel
├── hooks/useInfiniteScroll.ts new: IntersectionObserver on the sentinel → loadMore(25)
├── lib/filterPostings.ts    new: keyword, location, remote-only
└── hooks/useJobsBrowser.ts  default tab 'postings'; ?match=<id> still opens Matches
```

### Behavior on the postings tab

| Control | Behavior |
|---|---|
| Keyword | matches title, company, skills (case-insensitive) |
| Location | matches `location` text |
| Remote only | `workMode === 'remote'`, or `location` contains "remote" (many postings have no work mode) |
| Eligible only, Sort | hidden; postings are always newest first |
| Tab count | loaded count, with `+` until the last page is loaded (no full-table count) |
| Demo tag | shown only on Matches / Saved |

### Infinite scroll

- A sentinel row sits after the last card. When it comes within ~400px of the
  viewport and status is `CanLoadMore`, the next 25 load.
- The sentinel holds a real **Load more** button too. It's the keyboard and
  screen-reader path, and the fallback when the observer doesn't fire again.
- Status `LoadingMore` shows "Loading more…"; `Exhausted` shows "That's
  everything from the last 30 days."
- Filters run on the postings already loaded. If filters hide most cards, the
  sentinel stays in view: the observer fires once per entry into view, so it
  loads one page and then stops, and the **Load more** button takes over. It
  never chain-loads the whole table.

### States

- Loading first page: 3 placeholder cards.
- Empty: "No postings yet. New ones arrive every 6 hours."
- A thrown query error goes to the route's error boundary (no special state this round).

### Safety

- `applyUrl` is already http(s)-only at ingestion. The link uses
  `target="_blank" rel="noopener noreferrer"`.
- "Posted ago" reads the clock once per mount (`useState(() => Date.now())`),
  inside the page's existing `<Suspense>`, so it doesn't block the prerender
  like `/dashboard` did.

## Tests

- `list`: signed out → empty, finished page; newest first; second page
  continues from the cursor with no overlap; rows mapped to the card shape.
- `filterPostings`: keyword over skills, location, remote-only with a null
  work mode.
- `formatPostedAgo`: minutes, hours, days.

## Left to the builder

Card styling within DESIGN.md, copy wording, placeholder count.

## Branch

`feat/jobs-postings-tab`, cut from `feat/freehire-ingestion` because `main`
doesn't have `jobPostings` yet. Rebase onto `main` once PR #2 merges.
