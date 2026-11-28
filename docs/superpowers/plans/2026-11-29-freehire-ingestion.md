# Freehire Job Ingestion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every 6 hours, fetch the newest freehire postings for the owner's keywords and upsert them into a Convex `jobPostings` table; delete postings older than 30 days daily.

**Architecture:** `convex/crons.ts` triggers an `internalAction` that calls a provider module (`convex/integrations/freehire.ts`: fetch + Zod parse + mapping) once per keyword, then hands all postings to one `internalMutation` that upserts by `source + externalId`. A second `internalMutation` deletes expired rows in batches. No public functions.

**Tech Stack:** Convex (crons, internal actions/mutations), Zod 4, Vitest + `convex-test` (edge-runtime).

**Spec:** `docs/superpowers/specs/2026-11-29-freehire-ingestion-design.md`

## Global Constraints

- Follow `AGENTS.md` Convex guardrails: feature folder `convex/jobPostings/` (`model.ts` = validators/types only, no functions), provider code in `convex/integrations/freehire.ts`, schedules in `convex/crons.ts`, tables in `convex/schema.ts`.
- Read `convex/_generated/ai/guidelines.md` before writing Convex code. Crons use only `crons.interval`/`crons.cron` with `internal.*` references. `fetch` works in the default runtime — no `"use node"`.
- All functions are internal (`internalAction`, `internalMutation`) and declare `args` and `returns`. Internal functions return plain values, not `Result`.
- Bounded reads only: `.take(n)` or `.unique()`, never `.collect()`.
- Constants (exact): `PAGE_SIZE = 25`, every `{ hours: 6 }`, cleanup every `{ hours: 24 }`, `RETENTION_DAYS = 30`, `FETCH_TIMEOUT_MS = 15_000`, `DELETE_BATCH = 200`, `MAX_KEYWORDS = 10`.
- Search URL: `https://freehire.me/api/v1/jobs/search` with params `q`, `sort=posted_at`, `limit`. Requests carry only the keyword — no personal data. Headers `Accept: application/json` and generic `User-Agent: jobhunt-agent`.
- Convex env var name: `FREEHIRE_QUERIES` (comma-separated keywords). Never set it in tests by writing real env; use `vi.stubEnv`.
- Branch: `feat/freehire-ingestion` (already checked out). Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do not push.
- `convex/_generated/` is never hand-edited if codegen works; regenerate with `npx convex codegen` (fallback `npx convex dev --once`).

## Review Focus

1. **freehire returns 429/500/HTML or hangs** — that keyword is logged and skipped; other keywords still save. → Task 2 (timeout signal, non-OK throws) + Task 3 (`one failing keyword does not stop the others`).
2. **Same posting returned by two keywords in one run** — one row, not two. → Task 3 (`dedupes postings across keywords`).
3. **Item missing `work_mode`/`location`, or with bad `posted_at`/missing `public_slug`** — nulls for optional fields, item skipped for required ones; batch survives. → Task 2 parser tests.
4. **`FREEHIRE_QUERIES` unset or messy (`" react, ,react,next.js "`)** — unset does nothing; messy is trimmed, deduped, capped at 10. → Task 3 tests.
5. **Old posting returned by the API (posted > 30 days ago)** — not inserted. → Task 1 (`skips postings older than retention`).

---

### Task 1: `jobPostings` table, model, and mutations

**Files:**
- Create: `convex/jobPostings/model.ts`
- Create: `convex/jobPostings/mutations.ts`
- Create: `convex/jobPostings/jobPostings.test.ts`
- Modify: `convex/schema.ts` (add table)

**Interfaces:**
- Consumes: `nullableString` from `convex/lib/validators.ts`.
- Produces (in `model.ts`):
  - `workMode = v.union(v.literal('remote'), v.literal('hybrid'), v.literal('onsite'), v.null())`
  - `jobSource = v.literal('freehire')`
  - `jobPostingInput = v.object({ source: jobSource, externalId: v.string(), title: v.string(), company: v.string(), location: nullableString, countries: v.array(v.string()), workMode, employmentType: nullableString, skills: v.array(v.string()), applyUrl: v.string(), postedAt: v.number() })`
  - `upsertResult = v.object({ inserted: v.number(), updated: v.number() })`
  - Types: `JobPostingInput`, `UpsertResult` (via `Infer`), `JobPostingDoc = Doc<'jobPostings'>`.
- Produces (in `mutations.ts`):
  - `upsertMany = internalMutation({ args: { postings: v.array(jobPostingInput) }, returns: upsertResult })`
  - `deleteExpired = internalMutation({ args: {}, returns: v.number() })` — returns rows deleted this call.
- Schema: `jobPostings: defineTable(jobPostingInput.extend({ firstSeenAt: v.number() }))` with `.index('by_source_and_externalId', ['source', 'externalId'])` and `.index('by_postedAt', ['postedAt'])`.

- [ ] **Step 1: Write failing tests** in `jobPostings.test.ts` (header `// @vitest-environment edge-runtime`, `modules = import.meta.glob('/convex/**/*.*s')`, call via `internal.jobPostings.mutations.*`; a `posting(overrides)` fixture with `postedAt: Date.now() - DAY`):
  - `inserts new postings` — upsert 2 distinct → `{ inserted: 2, updated: 0 }`; table has 2 rows, each with `firstSeenAt` set.
  - `updates an existing posting instead of duplicating` — upsert A, then A with `title: 'Senior X'` → second result `{ inserted: 0, updated: 1 }`; 1 row, title `'Senior X'`, `firstSeenAt` unchanged.
  - `skips postings older than retention` — `postedAt: Date.now() - 31 * DAY` → `{ inserted: 0, updated: 0 }`; table empty.
  - `deleteExpired removes old rows and keeps recent ones` — seed via `t.run` one row at `-31 days`, one at `-1 day` → returns `1`; only the recent row remains.
  - `deleteExpired continues in batches` — `vi.useFakeTimers()` (restore with `vi.useRealTimers()` in `afterEach`); seed 201 old rows → first call returns `200`; `await t.finishAllScheduledFunctions(vi.runAllTimers)` → 0 old rows remain.
- [ ] **Step 2: Run** `npm test -- convex/jobPostings` → FAIL (module/table not found).
- [ ] **Step 3: Implement `model.ts`, the schema table, and `mutations.ts`.** `mutations.ts` holds `RETENTION_DAYS`, `DELETE_BATCH`, and a private helper `upsertPosting(ctx: MutationCtx, posting: JobPostingInput, now: number): Promise<'inserted' | 'updated'>` (lookup with `by_source_and_externalId` + `.unique()`). `deleteExpired` queries `by_postedAt` with `q.lt('postedAt', now - retention)`, `.take(DELETE_BATCH)`, deletes, and when it deleted exactly `DELETE_BATCH` calls `ctx.scheduler.runAfter(0, internal.jobPostings.mutations.deleteExpired, {})`.
- [ ] **Step 4: Regenerate types** — `npx convex codegen` (fallback `npx convex dev --once`) → `internal.jobPostings.mutations` exists in `convex/_generated/api.d.ts`.
- [ ] **Step 5: Run** `npm test -- convex/jobPostings` → PASS; `npx tsc --noEmit` → no errors outside `.next`.
- [ ] **Step 6: Commit** — `feat(convex): jobPostings table with upsert and expiry`.

---

### Task 2: freehire provider module

**Files:**
- Create: `convex/integrations/freehire.ts`
- Create: `convex/integrations/freehire.test.ts`

**Interfaces:**
- Consumes: `type JobPostingInput` from `convex/jobPostings/model.ts`.
- Produces:
  - `type ParsedPostings = { postings: JobPostingInput[]; skipped: number }`
  - `parseFreehireJobs(body: unknown): ParsedPostings` — throws if the envelope is not `{ data: unknown[] }`; per item, `safeParse` and skip failures (count in `skipped`).
  - `searchFreehireJobs(keyword: string, limit: number, fetchFn: typeof fetch = fetch): Promise<ParsedPostings>` — GET with `q`, `sort=posted_at`, `limit`; aborts after `FETCH_TIMEOUT_MS` via `AbortController`; throws `Error('freehire <status>')` on non-OK.
- Item mapping (Zod, freehire field → ours): `public_slug` (non-empty) → `externalId`; `title`, `company` (non-empty) → same; `location` (nullish) → `location ?? null`; `countries` (optional, default `[]`); `work_mode` (`remote|hybrid|onsite`, nullish; any other value → `null`) → `workMode`; `enrichment.employment_type` (nullish) → `employmentType`; `skills` (optional, default `[]`); `apply_url` (URL) → `applyUrl`; `posted_at` (string, `Date.parse` must be finite) → `postedAt` ms; `source: 'freehire'`.

- [ ] **Step 1: Write failing tests** (plain Node env, no convex-test):
  - `maps a full item` — fixture with every field → exact `JobPostingInput` (`postedAt === Date.parse('2026-11-28T15:21:42Z')`).
  - `missing work_mode and location become null` → `workMode: null, location: null`; unknown `work_mode: 'flexible'` → `null`.
  - `skips items without public_slug or with bad posted_at` — 3 items, 2 bad → `postings.length === 1, skipped === 2`.
  - `throws on a bad envelope` — `parseFreehireJobs({ error: 'x' })` throws.
  - `searchFreehireJobs sends keyword, sort and limit, with an abort signal` — fake `fetchFn` records the call: URL has `q=react`, `sort=posted_at`, `limit=25`; `init.signal` is an `AbortSignal`.
  - `searchFreehireJobs throws on non-OK` — fake returns `new Response('', { status: 429 })` → rejects with `/freehire 429/`.
- [ ] **Step 2: Run** `npm test -- convex/integrations` → FAIL.
- [ ] **Step 3: Implement `freehire.ts`** to the interface above.
- [ ] **Step 4: Run** `npm test -- convex/integrations` → PASS; `npx tsc --noEmit` clean.
- [ ] **Step 5: Commit** — `feat(convex): freehire search integration`.

---

### Task 3: Fetch action, crons, docs

**Files:**
- Create: `convex/jobPostings/actions.ts`
- Create: `convex/crons.ts`
- Modify: `convex/jobPostings/jobPostings.test.ts` (action tests)
- Modify: `AGENTS.md` ("Client and server access" env list: Convex env also needs `FREEHIRE_QUERIES`)

**Interfaces:**
- Consumes: `searchFreehireJobs` (Task 2), `internal.jobPostings.mutations.upsertMany` (Task 1).
- Produces: `fetchFromFreehire = internalAction({ args: {}, returns: v.null() })`.
- Behavior: keywords = `FREEHIRE_QUERIES` split on `,`, trimmed, empties dropped, deduped (case-insensitive), first `MAX_KEYWORDS`. None → `console.warn` and return. For each keyword sequentially: `searchFreehireJobs(keyword, PAGE_SIZE)` inside try/catch (failure → record keyword, `console.error`, continue). Dedupe all postings by `externalId` (keep first). If any, one `ctx.runMutation(internal.jobPostings.mutations.upsertMany, { postings })`. Log one summary line `{ keywords, fetched, inserted, updated, skipped, failedKeywords }`.
- `crons.ts`: `crons.interval('fetch freehire job postings', { hours: 6 }, internal.jobPostings.actions.fetchFromFreehire, {})` and `crons.interval('delete expired job postings', { hours: 24 }, internal.jobPostings.mutations.deleteExpired, {})`; `export default crons`.

- [ ] **Step 1: Write failing tests** in `jobPostings.test.ts` (use `vi.stubGlobal('fetch', ...)` returning freehire-shaped JSON keyed by the `q` param, `vi.stubEnv('FREEHIRE_QUERIES', ...)`; `afterEach` → `vi.unstubAllGlobals(); vi.unstubAllEnvs()`):
  - `saves postings from every keyword` — `'react,next.js'`, each returns 1 distinct item → 2 rows.
  - `dedupes postings across keywords` — both keywords return the same `public_slug` → 1 row.
  - `one failing keyword does not stop the others` — `'broken,react'`, `broken` → 500 → 1 row from `react`.
  - `cleans messy keywords` — `' react, ,REACT,next.js '` → fetch called exactly twice (`react`, `next.js`).
  - `does nothing when FREEHIRE_QUERIES is unset` → fetch not called, 0 rows.
  If `vi.stubEnv` is not visible inside convex-test's action runtime, fall back to setting/restoring `process.env.FREEHIRE_QUERIES` directly in the test.
- [ ] **Step 2: Run** `npm test -- convex/jobPostings` → new tests FAIL.
- [ ] **Step 3: Implement `actions.ts` and `crons.ts`;** add `FREEHIRE_QUERIES` to the AGENTS.md env list.
- [ ] **Step 4: Regenerate types** (as in Task 1) → `internal.jobPostings.actions.fetchFromFreehire` exists.
- [ ] **Step 5: Full check** — `npm test` → all pass; `npx tsc --noEmit` → clean outside `.next`; `npx eslint convex` → clean.
- [ ] **Step 6: Commit** — `feat(convex): scheduled freehire ingestion`.

---

### Task 4: Live smoke run (needs owner's keywords)

- [ ] **Step 1:** Ask the owner for keywords; owner (or agent, with approval) runs `npx convex env set FREEHIRE_QUERIES "<keywords>"` on the **dev** deployment.
- [ ] **Step 2:** `npx convex dev --once` then `npx convex run jobPostings/actions:fetchFromFreehire` → logs a summary with `inserted > 0`.
- [ ] **Step 3:** `npx convex data jobPostings --limit 5` → rows with real titles, `applyUrl`, `postedAt`.
- [ ] **Step 4:** Run the action again → summary shows `inserted` ≈ new postings only and `updated` for the rest (no duplicates).
