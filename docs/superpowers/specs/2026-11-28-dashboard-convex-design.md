# Dashboard on Convex — design

Date: 2026-11-28 · Status: draft for approval

## Intent

`/dashboard` shows demo data today (`src/views/dashboard/config/demoData.ts`,
returned by `useDashboard`). Replace it with real data from Convex, in code
that is **simple, secure, and clean**.

This is a personal tool with one user (the owner). The AI agent is the
automation: today it scores jobs pasted into chat; later it will read and
improve the owner's resume. Every job the agent scores should land on the
dashboard without the owner doing anything extra.

## Goals

- Owner signs in; nobody else can sign up or read data.
- One Convex query returns everything the dashboard renders; one hook reads it.
- Every job scored by the match tool in chat is saved to Convex automatically
  and appears on the dashboard live (no refresh).
- One definition of a job match, shared by the agent and Convex.
- Honest UI: real data, a loading state, or a clear empty state — never fake numbers.

## Non-goals (this round)

- Resume features (resume table, upload, versions, AI improvements) — next round, own brainstorm.
- Wiring the jobs page, applications page, or Add Application dialog to Convex.
  Applications and interviews on the dashboard will show empty states until then.
- Marking matches reviewed, bookmarking (`saved`), or setting `expiresAt`.
  The related stats read real columns but will be 0 for now.
- AI-generated companion tip. Background/scheduled agent runs.
- Multi-user support.

## Anti-goals

- API keys or secrets stored in Convex. The LLM API key stays a server-side env var.
- Any Convex function that trusts a user id, owner id, or token sent by the browser.
- Two hand-maintained copies of the job-match shape that can drift.
- Demo data kept alongside real data behind a toggle.

## Constraints

- Follow `AGENTS.md` (FSD layout, thin route files, hooks in `hooks/`, Convex
  rules) and `convex/_generated/ai/guidelines.md`. Read
  `node_modules/next/dist/docs/` before touching routing — this Next version
  differs from training data (e.g. middleware may be `proxy.ts`).
- Convex file names: letters, digits, `_`, `.` only — no hyphens.
- `src/mastra/` is owner-only. The owner approved exactly: moving
  `src/mastra/schemas/job-match.ts` (plus updating its import sites), editing
  `src/mastra/tools/match-job-tool.ts`, `src/mastra/agents/matching-instructions.ts`,
  and the `job-match-valid` eval. Nothing else in `src/mastra/`.
- No `.collect()` on growing tables; bounded reads only.

## Approaches considered

**Saving matches**

- **A. Match tool saves (chosen).** Chat route reads the owner's Clerk token and
  sets it in Mastra `requestContext`; `match-job-tool` calls a Convex mutation with
  it after scoring. One obvious place, authenticated as the owner, no extra secret.
  Cost: the tool now depends on Convex.
- B. Chat route saves by parsing the response stream for match-tool results.
  Keeps Mastra Convex-free, but stream parsing is fiddly and breaks on SDK changes.
- Picked A for simplicity and readability.

**Reading data**

- Client `useQuery` in the dashboard hook (chosen). Live updates when a match
  auto-saves mid-chat; `DashboardPage` is already a client component.
- Server `preloadQuery` — faster first paint but needs Clerk token plumbing on the
  server for little gain with one user. Rejected.

**Source of truth for the match shape**

- Zod `jobMatchSchema` is the single definition; Convex derives its validator via
  `convex-helpers/server/zod4` (chosen). Schema moves to a neutral shared location
  so Convex doesn't import from the owner-only `src/mastra/` folder.
- Hand-written Convex validator kept in sync manually — rejected (drift).

**Login**

- Clerk with sign-ups restricted to the owner's email (chosen) — least code, ready UI,
  official Convex + Next.js integration.
- Convex Auth / Better Auth — more code to own. Rejected for simplicity.

## Design

### 1. Login (Clerk)

- Add `@clerk/nextjs`. Clerk dashboard: restricted sign-up mode, owner's email
  allowlisted; activate Clerk's Convex integration.
- `convex/auth.config.ts` with the Clerk issuer domain (from env).
- `src/app/_providers/` holds `ClerkProvider` → `ConvexProviderWithClerk`
  (`convex/react-clerk`) with one `ConvexReactClient`. Root layout wraps children.
- Clerk route protection (middleware/proxy per this Next version) protects **every
  route except Clerk's sign-in pages** — workspace pages, `/api/chat` (GET history
  and POST), and the `/api/[...mastra]` catch-all, which today exposes every agent,
  tool, and memory endpoint unauthenticated. Signed-out page requests go to sign-in;
  signed-out API requests get 401.
- Owner check (defense in depth, *builder's call*): the proxy also requires the
  signed-in Clerk user id to equal `OWNER_CLERK_USER_ID` (server env); anyone else
  gets 403. This keeps "only the owner" true even if Clerk's restricted sign-up is
  misconfigured. Note: if the owner points Mastra Studio at `/api/*`, that will now
  need a session — Studio via `mastra dev` is unaffected.
- Env: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`,
  `OWNER_CLERK_USER_ID`, `CLERK_JWT_ISSUER_DOMAIN` (Convex env), existing
  `NEXT_PUBLIC_CONVEX_URL`. Update `.env.example` with names only.

**Owner decision (2026-11-28, after build):** the `OWNER_CLERK_USER_ID` check was
removed. Any signed-in Clerk user is allowed; Clerk's restricted sign-up mode is the
only control over who that can be. Convex data stays per-user via `tokenIdentifier`.

**Security model:** every Convex function calls `ctx.auth.getUserIdentity()`,
throws if null, and reads/writes only rows whose `ownerTokenIdentifier` equals
`identity.tokenIdentifier`. Next.js routes (pages, chat, Mastra catch-all) are
owner-only via the proxy. The chat thread and LLM key are therefore reachable only
by the owner.

### 2. Shared job-match schema

- Move `src/mastra/schemas/job-match.ts` → `src/shared/schemas/job-match.ts`
  (new `schemas/` segment: Zod schemas shared by app, agent, and Convex). Update
  Mastra imports. The file imports only `zod` — no `@/` aliases — so Convex can
  bundle it.
- Add a `job` block the matching agent extracts from the posting:
  `job: { title, company, workArrangement, employmentType, salary }`. *Builder's
  call:* `company` and `salary` are `string | null` (postings often omit them);
  `title`, `workArrangement`, `employmentType` are strings, with `.describe()` text
  telling the model to write `"Unknown"` when absent. The dashboard renders null
  company as "Unknown company". A save is never skipped for missing fields.
- Matching instructions / evals: see open questions.

### 3. Convex backend

- `convex/schema.ts` — `jobMatches` table built from `zodToConvex(jobMatchSchema)`
  fields plus app fields: `ownerTokenIdentifier`, `saved` (false on auto-save),
  `reviewedAt` (null), `expiresAt` (null), and `dedupeKey` (string). Keep existing
  indexes; add `by_ownerTokenIdentifier_and_dedupeKey` for upsert.
- *Builder's call — "same job":* `dedupeKey` = lowercased, trimmed, whitespace-
  collapsed `company + "|" + title` (null company → `"unknown"`). Re-scoring the same
  job patches the score fields only; `saved`, `reviewedAt`, `expiresAt`, and
  `_creationTime` are kept, so a re-score does not count as "new today". Known
  limit: same title at the same company in two cities merges — acceptable for one
  person pasting jobs by hand.
- `convex/contracts.ts` — remove hand-written `jobMatchDetail`/`jobsBrowserData`;
  `jobMatchSummary` stays as the slim dashboard row
  (`id, title, company, workArrangement, salary, matchScore, eligibility`).
  Remove `companion` from `dashboardData`.
- `convex/lib/auth.ts` — `requireOwner(ctx)` returns `tokenIdentifier` or throws.
  The one auth helper every function uses.
- `convex/jobMatches.ts` — `save` mutation: args = the Zod-derived match validator;
  upserts by (owner, company, title) so re-scoring the same job updates it instead of
  duplicating.
- `convex/dashboard.ts` — `get` query, `returns: dashboardData`:
  - `topMatches`: top 3 by `matchScore` via index, descending.
  - `matchesToReview`: owner's matches with `reviewedAt === null`.
  - `newMatchesToday`: matches with `_creationTime` in the last 24h.
  - `savedJobs` / `savedJobsExpiring`: `saved === true`; expiring = `expiresAt`
    within 7 days.
  - `applications` / `activeApplications`: all vs. stage not in `SAVED`/`CLOSED`.
  - `interviews`: applications with an upcoming `interview`, sorted by `startsAt`.
  - Counts read at most 500 rows per table via `.take(500)` — fine for one person.
- Delete the untracked `convex/src/` folder (owner-approved; see Owner answers).

### 3b. Convex structure (owner decision, 2026-11-28)

Service layer + mappers + Result helper:

```
convex/
├── schema.ts            # tables + indexes only
├── dashboard.ts         # public API, thin: auth → service → ok()/err()
├── jobMatches.ts        # public API, thin
├── services/            # business logic + DB reads/writes; owner passed in; plain data out
├── mappers/             # doc → returned shape (toJobMatchSummary, toApplicationSummary, toInterview)
├── validators/          # replaces contracts.ts (jobMatch, application, dashboard)
└── lib/                 # auth.ts getOwner (no throw), result.ts, dedupeKey.ts
```

- Public functions return `Result<T>` = `{ ok: true, data } | { ok: false, error: ErrorCode }`,
  declared with `returns: resultOf(validator)`. `ErrorCode` starts as `'UNAUTHENTICATED'` only.
- Callers branch on `ok`: the Mastra tool logs the error code; `useDashboard` surfaces an error state.
- `AGENTS.md` Convex section is updated to document this structure.

### 4. Agent auto-save

- `src/app/api/chat/route.ts`: build Mastra `requestContext` **on the server**,
  overriding anything in the request body (the body is client-controlled and is
  spread into params today). Put a **token getter function** in it — not a token
  string. *Builder's call, why:* Clerk session tokens live ~60s and the save runs at
  the end of a long streamed turn, so the token must be minted at save time; and a
  function isn't serialized into Mastra traces (mastra.db / DuckDB), so no token is
  ever stored there.
- **Verify first (spike):** confirm Clerk's server `getToken` still works when
  called from inside the tool after the stream has started. If it doesn't, fallback:
  a `CONVEX_AGENT_SECRET` env var (Next server + Convex env) checked by the save
  mutation, with the owner's `tokenIdentifier` from Convex env
  (`OWNER_TOKEN_IDENTIFIER`). Report which path was taken.
- `match-job-tool.ts`: after scoring, save via the `ConvexHttpClient` from
  `src/shared/api/convex/` (per AGENTS.md), authenticated with a freshly fetched
  token (a per-call client or `setAuth` per call — never a shared client holding a
  token across requests). If no token, or the save fails, log and still return the
  score — saving must never break the chat answer.
- Convex access goes through `src/shared/api/convex/` (re-exports `api`).

### 5. Frontend

- `src/shared/api/convex/index.ts` — re-export `api`; `ConvexReactClient` instance.
- `src/views/dashboard/hooks/useDashboard.ts` — `useQuery(api.dashboard.get)`,
  skipped until `useConvexAuth().isAuthenticated`. Returns `undefined` while loading.
- `DashboardPage` — loading skeleton while `undefined`; renders sections from data.
- Empty states per section: top matches → "No matches yet — paste a job into chat to
  score it" (link to `/chat`); interviews and applications → short empty lines.
- Header copy handles 0 new matches gracefully.
- AI companion: quick actions move to `src/views/dashboard/config/`; tip is a fixed
  line until the resume round.
- Delete `demoData.ts`, `isDemo`, and the `DemoDataTag` use on this page.
  `model/types.ts` derives types from the Convex query return type where practical.

### 6. Tests

- `convex-test` + vitest: `dashboard.get` returns only the caller's rows and correct
  counts; `jobMatches.save` upserts and rejects unauthenticated calls.
- Manual: sign in, paste a job in chat, watch it appear on `/dashboard` live.

## Owner answers (2026-11-28)

1. **Approved:** the builder may edit `src/mastra/agents/matching-instructions.ts`
   and the `job-match-valid` eval in `src/mastra/evals/` so the agent reliably fills
   the `job` block and the eval gate still passes. Together with the schema move and
   `match-job-tool.ts`, these are the only `src/mastra/` files in scope.
2. **Local only** this round: Clerk development instance, Convex dev deployment.
   Production setup is a later task.
3. **Approved:** delete the whole untracked `convex/src/` folder
   (`dashboard/queries/dashboard-query.ts`, `queries/save-response.ts`,
   `models/contracts.ts`).

## Left to the builder

- Exact skeleton/empty-state markup (follow `DESIGN.md`).
- File split inside `convex/lib/`, test file layout, naming of helpers.
- Whether `useDashboard` reshapes data or passes the query result straight through.
