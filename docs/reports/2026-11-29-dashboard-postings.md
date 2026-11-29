# Dashboard "New postings" panel — report

**Summary:** The dashboard now shows a **New postings · N today** panel under
Top matches: the 5 newest postings with an **Apply ↗** link each, and
**View all** to `/jobs`. It no longer looks empty while matches and
applications are still 0.

## Files

```text
convex/dashboard/
├── model.ts          stats.newPostingsToday, latestPostings (jobPostingCard[]); DashboardInput one field per line
├── mappers.ts        toDashboard maps latestPostings with toJobPostingCard; stats carries postingsToday
├── queries.ts        new readPostings: 5 newest + count of the last 24 h (bounded take(500))
└── dashboard.test.ts + 2 tests (24 h count, 5 newest as cards); zero-state assertions gain the new fields
src/views/dashboard/
├── ui/LatestPostings.tsx       new panel
├── ui/DashboardContent.tsx     panel placed under Top matches; companion spans 3 rows
└── lib/toDashboardState.test.ts fixture gains the new fields
```

## Most important code

### `convex/dashboard/queries.ts` — shared postings, bounded reads

```ts
const latestPostings = await ctx.db
  .query('jobPostings')
  .withIndex('by_postedAt')
  .order('desc')
  .take(LATEST_POSTINGS);
const postedToday = await ctx.db
  .query('jobPostings')
  .withIndex('by_postedAt', (q) => q.gte('postedAt', now - DAY_MS))
  .take(READ_LIMIT);
```

Postings aren't owner-scoped, but the query still requires sign-in (it runs
after `getOwner`). "Today" means the last 24 hours from the `now` the client
passes, so the query never reads the clock. The count tops out at 500, far
above the ~300 a day three keywords bring in.

### `src/views/dashboard/ui/LatestPostings.tsx` — the panel

Each row shows title, company · location · posted ago, and an external Apply
link (`target="_blank" rel="noopener noreferrer"`). "Posted ago" reads the
clock once per mount, inside the dashboard's `<Suspense>`.

## Verified

- `npm test` → 94/94
- `npx tsc --noEmit` → only the old `.next/` errors; eslint clean on changed folders
- `compile_route /dashboard` → no issues
- `npx convex run dashboard/queries:get` on dev with an identity →
  `newPostingsToday: 61`, 5 latest postings newest first

## For you

- Open `/dashboard` signed in: the New postings panel sits under Top matches.
