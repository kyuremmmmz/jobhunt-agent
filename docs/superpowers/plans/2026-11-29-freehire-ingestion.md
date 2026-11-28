# Freehire Job Ingestion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every 6 hours, fetch the newest freehire postings for the owner's keywords and save them in Convex. Once a day, delete postings older than 30 days.

**Architecture:**

```text
convex/crons.ts
  every 6h  → jobPostings/actions.fetchFromFreehire
                for each keyword → integrations/freehire.searchFreehireJobs
                one call         → jobPostings/mutations.upsertMany
  every 24h → jobPostings/mutations.deleteExpired
```

All functions are internal. No public functions this round.

**Tech Stack:** Convex (crons, internal actions and mutations), Zod 4, Vitest with convex-test (edge-runtime).

**Spec:** docs/superpowers/specs/2026-11-29-freehire-ingestion-design.md

## Global Constraints

- **Follow the AGENTS.md Convex guardrails.** Feature folder is convex/jobPostings/. Provider code goes in convex/integrations/freehire.ts. Schedules go in convex/crons.ts.
- **Read convex/_generated/ai/guidelines.md** before writing Convex code.
- **Readable code, not dense code.**
  - One field per line in validators and objects.
  - No long chained one-liners. Split work into small named steps or helpers.
  - No inline type literals in signatures. Every parameter and return type is a named alias.
- **Aliases, never raw generic types.**
  - Use the aliases declared in convex/jobPostings/model.ts, such as JobPostingDoc and JobPostingInput.
  - Never write `Doc<'jobPostings'>`, `Id<...>`, `Infer<...>`, or `z.infer<...>` outside an alias declaration.
  - The freehire response alias (FreehireJob) is declared once at the top of the integration file, because it is provider-specific.
- **Internal functions.** Every function uses internalAction or internalMutation and declares `args` and `returns`. They return plain values, not Result.
- **Bounded reads.** Use `.take(n)` or `.unique()`, never `.collect()`.
- **Crons.** Use only `crons.interval` with `internal.*` references. `fetch` works in the default runtime, so no "use node".
- **Codegen.** Never hand-edit convex/_generated/. Regenerate with `npx convex codegen`, or fall back to `npx convex dev --once`.
- **Git.** Branch feat/freehire-ingestion is already checked out. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Do not push.

### Constants

```ts
PAGE_SIZE = 25            // postings per keyword per run
FETCH_EVERY = { hours: 6 }
CLEANUP_EVERY = { hours: 24 }
RETENTION_DAYS = 30
FETCH_TIMEOUT_MS = 15_000
DELETE_BATCH = 200
MAX_KEYWORDS = 10
```

### freehire request

```text
GET https://freehire.me/api/v1/jobs/search
  ?q=<keyword>
  &sort=posted_at
  &limit=<PAGE_SIZE>

Headers:
  Accept: application/json
  User-Agent: jobhunt-agent
```

Requests carry only the keyword, never personal data.

### Environment

Convex env var: FREEHIRE_QUERIES, with comma-separated keywords. Tests set it with `vi.stubEnv`, never real env.

## Review Focus

1. **freehire returns 429, 500, HTML, or hangs.** That keyword is logged and skipped, and the other keywords still save. Covered in Task 2 (timeout, non-OK throws) and Task 3 ("one failing keyword does not stop the others").
2. **The same posting comes back for two keywords in one run.** It becomes one row. Covered in Task 3 ("dedupes postings across keywords").
3. **An item is missing work_mode or location, or has a bad posted_at or no public_slug.** Optional fields become null, and items missing required fields are skipped. The batch survives. Covered in the Task 2 parser tests.
4. **FREEHIRE_QUERIES is unset or messy.** Unset does nothing. Messy input is trimmed, deduped, and capped at 10. Covered in the Task 3 tests.
5. **The API returns a posting older than 30 days.** It is not inserted. Covered in Task 1 ("skips postings older than retention").

---

### Task 1: jobPostings table, model, and mutations

**Files:**

- Create: convex/jobPostings/model.ts
- Create: convex/jobPostings/mutations.ts
- Create: convex/jobPostings/jobPostings.test.ts
- Modify: convex/schema.ts

**Interfaces.** model.ts holds validators and aliases only:

```ts
export const workMode = v.union(
  v.literal('remote'),
  v.literal('hybrid'),
  v.literal('onsite'),
  v.null(),
);

export const jobSource = v.literal('freehire');

export const jobPostingInput = v.object({
  source: jobSource,
  externalId: v.string(),
  title: v.string(),
  company: v.string(),
  location: nullableString,
  countries: v.array(v.string()),
  workMode,
  employmentType: nullableString,
  skills: v.array(v.string()),
  applyUrl: v.string(),
  postedAt: v.number(),
});

export const upsertResult = v.object({
  inserted: v.number(),
  updated: v.number(),
});

export type JobPostingDoc = Doc<'jobPostings'>;
export type JobPostingId = Id<'jobPostings'>;
export type JobPostingInput = Infer<typeof jobPostingInput>;
export type WorkMode = Infer<typeof workMode>;
export type UpsertResult = Infer<typeof upsertResult>;
export type UpsertOutcome = 'inserted' | 'updated';
export type ParsedPostings = {
  postings: JobPostingInput[];
  skipped: number;
};
```

The table goes in schema.ts:

```ts
jobPostings: defineTable(jobPostingInput.extend({ firstSeenAt: v.number() }))
  .index('by_source_and_externalId', ['source', 'externalId'])
  .index('by_postedAt', ['postedAt']),
```

The functions go in mutations.ts:

```ts
upsertMany    = internalMutation({ args: { postings: v.array(jobPostingInput) }, returns: upsertResult })
deleteExpired = internalMutation({ args: {}, returns: v.number() })   // rows deleted this call

// private helper
upsertPosting(ctx: MutationCtx, posting: JobPostingInput, now: number): Promise<UpsertOutcome>
```

**Behavior:**

```text
upsertMany
  cutoff = now - RETENTION_DAYS
  for each posting with postedAt >= cutoff:
    upsertPosting → count inserted / updated

upsertPosting
  existing = by_source_and_externalId (source, externalId).unique()
  found → patch posting fields → 'updated'
  new   → insert { ...posting, firstSeenAt: now } → 'inserted'

deleteExpired
  old = by_postedAt, postedAt < cutoff, take(DELETE_BATCH)
  delete each
  if deleted === DELETE_BATCH → scheduler.runAfter(0, deleteExpired)
  return deleted
```

- [ ] **Step 1: Write failing tests** in jobPostings.test.ts.
  - Header `// @vitest-environment edge-runtime`. Modules come from `import.meta.glob('/convex/**/*.*s')`. Call functions through `internal.jobPostings.mutations`.
  - Use a `posting(overrides)` fixture typed as JobPostingInput, with postedAt one day ago.
  - Restore timers in `afterEach` with `vi.useRealTimers()`.

  | Test | Expect |
  |---|---|
  | inserts new postings | 2 distinct postings return `{ inserted: 2, updated: 0 }`. There are 2 rows, and each has firstSeenAt. |
  | updates an existing posting instead of duplicating | Saving A again with a new title returns `{ inserted: 0, updated: 1 }`. There is 1 row with the new title, and firstSeenAt is unchanged. |
  | skips postings older than retention | A posting from 31 days ago returns `{ inserted: 0, updated: 0 }`. The table is empty. |
  | deleteExpired removes old rows and keeps recent ones | Rows from 31 days ago and 1 day ago: the call returns 1, and only the recent row remains. |
  | deleteExpired continues in batches | With fake timers and 201 old rows, the first call returns 200. After `t.finishAllScheduledFunctions(vi.runAllTimers)`, 0 old rows remain. |

- [ ] **Step 2: Run** `npm test -- convex/jobPostings`. Expect FAIL.
- [ ] **Step 3: Implement** model.ts, the schema table, and mutations.ts as above.
- [ ] **Step 4: Regenerate types.** `internal.jobPostings.mutations` should exist in api.d.ts.
- [ ] **Step 5: Run** `npm test -- convex/jobPostings` (expect PASS) and `npx tsc --noEmit` (expect clean outside .next).
- [ ] **Step 6: Commit:** `feat(convex): jobPostings table with upsert and expiry`.

---

### Task 2: freehire provider module

**Files:**

- Create: convex/integrations/freehire.ts
- Create: convex/integrations/freehire.test.ts

**Interfaces:**

```ts
// top of freehire.ts: provider-specific schema and aliases
const freehireJob = z.object({ ... })          // see mapping table below
type FreehireJob = z.infer<typeof freehireJob>;
type FetchFn = typeof fetch;

export function parseFreehireJobs(body: unknown): ParsedPostings
export function searchFreehireJobs(
  keyword: string,
  limit: number,
  fetchFn: FetchFn = fetch,
): Promise<ParsedPostings>

// private mapper
function toJobPostingInput(job: FreehireJob): JobPostingInput
```

**Mapping (freehire → ours):**

| freehire field | Rule | Our field |
|---|---|---|
| public_slug | required, non-empty | externalId |
| title | required, non-empty | title |
| company | required, non-empty | company |
| location | optional | location (null if missing) |
| countries | optional | countries ([] if missing) |
| work_mode | remote, hybrid, or onsite; anything else or missing becomes null | workMode |
| enrichment.employment_type | optional | employmentType (null if missing) |
| skills | optional | skills ([] if missing) |
| apply_url | required URL | applyUrl |
| posted_at | required; `Date.parse` must be finite | postedAt (ms) |
| (none) | always the literal value | source: 'freehire' |

**Behavior:**

```text
parseFreehireJobs(body)
  envelope must be { data: unknown[] }, else throw
  each item: safeParse → ok → toJobPostingInput
                       → fail → skipped++

searchFreehireJobs(keyword, limit, fetchFn)
  build URL (see "freehire request")
  AbortController, abort after FETCH_TIMEOUT_MS
  response not ok → throw Error('freehire <status>')
  return parseFreehireJobs(await response.json())
```

- [ ] **Step 1: Write failing tests.** These are plain unit tests with no convex-test.

  | Test | Expect |
  |---|---|
  | maps a full item | A fixture with every field maps to the exact JobPostingInput, with postedAt equal to `Date.parse('2026-11-28T15:21:42Z')`. |
  | missing work_mode and location become null | Both are null. `work_mode: 'flexible'` also becomes null. |
  | skips items without public_slug or with bad posted_at | 3 items, 2 bad: 1 posting comes back and skipped is 2. |
  | throws on a bad envelope | `{ error: 'x' }` throws. |
  | sends keyword, sort and limit, with an abort signal | The fake fetchFn sees q=react, sort=posted_at, limit=25, and the signal is an AbortSignal. |
  | throws on non-OK | A 429 response rejects with /freehire 429/. |

- [ ] **Step 2: Run** `npm test -- convex/integrations`. Expect FAIL.
- [ ] **Step 3: Implement** freehire.ts as above.
- [ ] **Step 4: Run** `npm test -- convex/integrations` (expect PASS) and `npx tsc --noEmit` (expect clean).
- [ ] **Step 5: Commit:** `feat(convex): freehire search integration`.

---

### Task 3: Fetch action, crons, docs

**Files:**

- Create: convex/jobPostings/actions.ts
- Create: convex/crons.ts
- Modify: convex/jobPostings/jobPostings.test.ts (action tests)
- Modify: AGENTS.md. The env list under "Client and server access" gains FREEHIRE_QUERIES (Convex env).

**Interfaces:**

```ts
// model.ts (add)
export type FetchSummary = {
  keywords: string[];
  fetched: number;
  inserted: number;
  updated: number;
  skipped: number;
  failedKeywords: string[];
};

// actions.ts
fetchFromFreehire = internalAction({ args: {}, returns: v.null() })

// private helpers in actions.ts
readKeywords(raw: string | undefined): string[]
dedupeByExternalId(postings: JobPostingInput[]): JobPostingInput[]
```

**Behavior:**

```text
fetchFromFreehire
  keywords = readKeywords(process.env.FREEHIRE_QUERIES)
             split on ","  → trim → drop empty → dedupe (case-insensitive) → first MAX_KEYWORDS
  none → console.warn, return

  for each keyword (one at a time):
    try   searchFreehireJobs(keyword, PAGE_SIZE) → collect postings, add skipped
    catch → failedKeywords.push(keyword), console.error, continue

  postings = dedupeByExternalId(all)
  if postings → one runMutation(upsertMany, { postings })
  console.log(summary: FetchSummary)
```

The crons file:

```ts
const crons = cronJobs();

crons.interval(
  'fetch freehire job postings',
  { hours: 6 },
  internal.jobPostings.actions.fetchFromFreehire,
  {},
);

crons.interval(
  'delete expired job postings',
  { hours: 24 },
  internal.jobPostings.mutations.deleteExpired,
  {},
);

export default crons;
```

- [ ] **Step 1: Write failing tests** in jobPostings.test.ts.
  - Stub `fetch` with `vi.stubGlobal`. It returns freehire-shaped JSON keyed by the q param.
  - Set keywords with `vi.stubEnv('FREEHIRE_QUERIES', ...)`.
  - In `afterEach`, call `vi.unstubAllGlobals()` and `vi.unstubAllEnvs()`.
  - If stubEnv is not visible inside convex-test's action runtime, set and restore `process.env.FREEHIRE_QUERIES` directly.

  | Test | Expect |
  |---|---|
  | saves postings from every keyword | `'react,next.js'`, with 1 distinct item each, gives 2 rows. |
  | dedupes postings across keywords | Both keywords return the same public_slug, giving 1 row. |
  | one failing keyword does not stop the others | With `'broken,react'`, broken returns 500. 1 row comes from react. |
  | cleans messy keywords | `' react, ,REACT,next.js '` calls fetch exactly twice. |
  | does nothing when FREEHIRE_QUERIES is unset | fetch is not called, and there are 0 rows. |

- [ ] **Step 2: Run** `npm test -- convex/jobPostings`. Expect the new tests to FAIL.
- [ ] **Step 3: Implement** actions.ts and crons.ts, then update AGENTS.md.
- [ ] **Step 4: Regenerate types.** `internal.jobPostings.actions.fetchFromFreehire` should exist.
- [ ] **Step 5: Full check.**
  - `npm test`: all pass.
  - `npx tsc --noEmit`: clean outside .next.
  - `npx eslint convex`: clean.
- [ ] **Step 6: Commit:** `feat(convex): scheduled freehire ingestion`.

---

### Task 4: Live smoke run (needs the owner's keywords)

- [ ] **Step 1:** Get keywords from the owner. With approval, set them on the **dev** deployment:

  ```bash
  npx convex env set FREEHIRE_QUERIES "<keywords>"
  ```

- [ ] **Step 2:** Push, then run once. The summary log should show inserted > 0.

  ```bash
  npx convex dev --once
  npx convex run jobPostings/actions:fetchFromFreehire
  ```

- [ ] **Step 3:** Check the data. Rows should have real titles, applyUrl, and postedAt.

  ```bash
  npx convex data jobPostings --limit 5
  ```

- [ ] **Step 4:** Run the action again. The summary should show inserted counting only new postings and updated counting the rest, with no duplicates.
