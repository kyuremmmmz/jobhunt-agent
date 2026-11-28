# Scheduled job ingestion from freehire — design

Date: 2026-11-29 · Status: draft for approval · Size: small change (short design)

## Intent

Today jobs reach the app only when the owner pastes one into chat. The owner
wants an automation: **cron → getJobs → save to Convex**, so fresh postings
arrive on their own. Source must be an API (no scraping or crawling done by
us) and open source.

## Goals

- Every 6 hours, fetch the newest postings for the owner's search keywords
  from freehire and store them in Convex.
- Roughly 20+ new postings per keyword per run (owner: "at least 20 mga bago").
- No duplicates: the same posting fetched twice is one row.
- The table stays bounded: postings older than 30 days are deleted.
- One provider failing or returning junk never crashes the run or writes bad rows.

## Non-goals (this round)

- Scoring postings against the resume (next round; resume is not in Convex yet).
- Showing postings on the Jobs page (it currently shows `jobMatches`; wiring is a later round).
- Storing descriptions (search returns a ~1,000-char HTML preview only; scoring
  will fetch the full text when it needs it).
- Other providers (Himalayas, Arbeitnow, company ATS boards). The integration
  seam allows adding them later as one file each.

## Anti-goals

- Scraping or crawling any site ourselves.
- Sending personal data (name, email) to freehire. Requests carry only the keyword.
- Public Convex functions that expose or modify postings without auth (this round adds none).

## Source: freehire

MIT-licensed ([strelov1/freehire](https://github.com/strelov1/freehire)) with a
hosted keyless API. Verified by live calls on 2026-11-28:

- `GET https://freehire.me/api/v1/jobs/search?q=<keyword>&sort=posted_at&limit=<n>` → 200,
  newest first. Envelope `{ data: Job[], meta: { total, limit, offset } }`.
- Keyless rate limit: `x-ratelimit-limit: 300` per ~60 s window. We use a handful per run.
- Job fields used: `public_slug` (stable id), `title`, `company`, `location`,
  `countries[]`, `work_mode` (`remote|hybrid|onsite`, **often missing**),
  `enrichment.employment_type` (optional), `skills[]`, `apply_url`, `posted_at`, `source`.
- Caveat accepted: freehire's own upstream includes LinkedIn listings. We call
  its API; we do not scrape.
- Personal, non-commercial use is free; showing listings in a product offered
  to others would need their paid plan.

## Approaches

- **A. Search polling (chosen).** Per keyword, `GET /jobs/search` sorted by
  `posted_at`, upsert by `public_slug`. Stateless; dedupe absorbs overlap
  between runs. Cost: a keyword with more than the page size of new postings
  in 6 h loses the overflow.
- B. Changes feed `/jobs/changes`. Returns every change across 5M+ jobs since a
  cursor; we would fetch mostly irrelevant data. Rejected.
- C. A plus a stored "last seen `posted_at`" cursor to stop early. Extra state
  for little gain; can be added later. Rejected for now.

## Design

```text
convex/crons.ts
  every 6h  → internal.jobPostings.actions.fetchFromFreehire
  every 24h → internal.jobPostings.mutations.deleteExpired

fetchFromFreehire (internalAction)
  keywords = FREEHIRE_QUERIES env, comma-separated, trimmed, empties dropped
  none → log warning, return
  for each keyword (sequential):
    searchFreehireJobs(keyword, PAGE_SIZE)   // convex/integrations/freehire.ts
      fetch with 15 s timeout, generic User-Agent
      non-200 / bad JSON → throw; caught per keyword, logged, next keyword
      each item parsed with Zod; invalid items skipped and counted
      → JobPostingInput[]
  one ctx.runMutation(upsertMany, { postings })
  log { keywords, fetched, inserted, updated, skipped, failedKeywords }

upsertMany (internalMutation)
  drop postings with postedAt older than 30 days
  for each: look up by_source_and_externalId
    new   → insert { ...posting, firstSeenAt: now }
    found → patch posting fields
  returns { inserted, updated }

deleteExpired (internalMutation)
  delete rows with postedAt < now - 30 days via by_postedAt, take(200)
  hit 200 → schedule itself again (runAfter 0)
```

### Table `jobPostings` (shared, not owner-scoped)

Postings are public data and the cron has no signed-in user, so this table
has no `ownerTokenIdentifier`. Anything personal about a posting (saved,
scored, applied) will live in owner-scoped tables that reference it.

| Field | Type |
|---|---|
| `source` | `'freehire'` (literal union, grows with providers) |
| `externalId` | string (freehire `public_slug`) |
| `title`, `company` | string |
| `location` | string \| null |
| `countries` | string[] |
| `workMode` | `'remote' \| 'hybrid' \| 'onsite' \| null` |
| `employmentType` | string \| null |
| `skills` | string[] |
| `applyUrl` | string |
| `postedAt` | number (ms) |
| `firstSeenAt` | number (ms) |

Indexes: `by_source_and_externalId`, `by_postedAt`.

### Files (per AGENTS.md guardrails)

- `convex/integrations/freehire.ts` — request + Zod response schema + `toJobPostingInput` mapping.
- `convex/jobPostings/model.ts` — `jobPostingInput` validator, `workMode` validator, `JobPostingDoc` alias. No functions.
- `convex/jobPostings/actions.ts` — `fetchFromFreehire`.
- `convex/jobPostings/mutations.ts` — `upsertMany`, `deleteExpired`.
- `convex/jobPostings/jobPostings.test.ts` — convex-test.
- `convex/crons.ts` — the two schedules.
- `convex/schema.ts` — the table.
- AGENTS.md — env list gains `FREEHIRE_QUERIES` (Convex env).

### Constants

`PAGE_SIZE = 25` per keyword, `INTERVAL = 6 h`, `RETENTION_DAYS = 30`,
`FETCH_TIMEOUT_MS = 15_000`, `DELETE_BATCH = 200`. Live check: "react" alone
produced 20 new postings in ~2 hours, so 25 per keyword per run comfortably
meets "at least 20 new".

## Tests

- Mapper: a valid freehire item maps correctly; missing `work_mode` → `null`;
  bad `posted_at` or missing `public_slug` → skipped.
- `upsertMany`: inserts new; second call with same posting updates, no duplicate;
  posting older than 30 days is not inserted.
- `deleteExpired`: removes old rows, keeps recent ones.
- `fetchFromFreehire` with stubbed `fetch`: one keyword fails, the other still saves;
  empty `FREEHIRE_QUERIES` does nothing.

## Owner setup after merge

`npx convex env set FREEHIRE_QUERIES "react,next.js,typescript"` (owner picks keywords).

## Left to the builder

Log wording, Zod schema details beyond the fields above, test fixture contents.
