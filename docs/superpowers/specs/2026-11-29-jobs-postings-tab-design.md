# Jobs page: "New postings" tab — design

Date: 2026-11-29 · Status: draft for approval · Size: small change (short design)

## Intent

The freehire cron (PR #2) fills `jobPostings` every 6 hours, but nothing in
the app shows it. The owner wants those postings on the Jobs page as real data.

## Goals

- `/jobs` opens on a **New postings** tab listing real postings, newest first.
- 25 at a time, with a **Load more** button.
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

## Design

### Backend: `convex/jobPostings/queries.ts`

```text
list (public query)
  args:    { limit: number }               // clamped to 1..100
  returns: resultOf(jobPostingPage)
  getOwner → null → err('UNAUTHENTICATED')
  read by_postedAt, newest first, take(limit + 1)
  → ok(toJobPostingPage(rows, limit))
```

`take(limit + 1)` tells us whether there is more without counting the table.
**Load more** raises `limit` by 25. The query re-runs with the bigger limit, so
no cursor and no `usePaginatedQuery`. That hook can't be used here anyway,
because it needs the raw page shape and rule 8 wraps every return in `Result`.

`convex/jobPostings/model.ts` gains these validators and aliases:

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

jobPostingPage = v.object({
  postings: v.array(jobPostingCard),
  hasMore: v.boolean(),
})

type JobPostingCard = Infer<typeof jobPostingCard>
type JobPostingPage = Infer<typeof jobPostingPage>
```

`convex/jobPostings/mappers.ts` holds `toJobPostingCard(doc)` and
`toJobPostingPage(docs, limit)`.

### Frontend

```text
src/entities/job/
├── model/types.ts           + JobPosting (mirrors JobPostingCard)
├── hooks/useJobPostings.ts  new: useQuery(list, { limit }) → { status, postings, hasMore, loadMore }
└── lib/formatPostedAgo.ts   new: (postedAt, now) → "3h ago"

src/views/jobs/
├── ui/JobsToolbar.tsx       tabs: New postings · Matches · Saved
├── ui/JobsBrowser.tsx       postings tab → postings list; other tabs → today's match list + panel
├── ui/JobPostingCard.tsx    new: title, company · location · posted ago, skills, Apply ↗
├── ui/JobPostingsList.tsx   new: list + loading / empty / error + Load more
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
| Tab count | loaded count, with `+` when `hasMore` (no full-table count) |
| Demo tag | shown only on Matches / Saved |

Filters run on the postings already loaded. If filters hide everything and
`hasMore` is true, the empty state offers **Load more**.

### States

- Loading: 3 placeholder cards.
- Empty: "No postings yet. New ones arrive every 6 hours."
- Error: "Couldn't load postings." (same tone as the dashboard).

### Safety

- `applyUrl` is already http(s)-only at ingestion. The link uses
  `target="_blank" rel="noopener noreferrer"`.
- "Posted ago" reads the clock once per mount (`useState(() => Date.now())`),
  inside the page's existing `<Suspense>`, so it doesn't block the prerender
  like `/dashboard` did.

## Tests

- `list`: signed out → `UNAUTHENTICATED`; newest first; `limit` respected and
  `hasMore` correct; `limit` clamped to 100.
- `filterPostings`: keyword over skills, location, remote-only with a null
  work mode.
- `formatPostedAgo`: minutes, hours, days.

## Left to the builder

Card styling within DESIGN.md, copy wording, placeholder count.

## Branch

`feat/jobs-postings-tab`, cut from `feat/freehire-ingestion` because `main`
doesn't have `jobPostings` yet. Rebase onto `main` once PR #2 merges.
