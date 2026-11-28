# Dashboard on Convex Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the dashboard's demo data with live, owner-only Convex data, filled automatically by the agent's job-match tool.

**Architecture:** Clerk login (owner only) guards every Next route and every Convex function. One Zod `jobMatchSchema` in `src/shared/schemas/` defines a match for the agent and Convex (via `convex-helpers` zod4). The match tool saves each scored job through an authenticated `ConvexHttpClient`; the dashboard reads one `dashboard.get` query with `useQuery`, so new matches appear live.

**Tech Stack:** Next.js 16 (App Router, `proxy.ts`), Convex, `convex-helpers`, Clerk (`@clerk/nextjs`, `convex/react-clerk`), Mastra 1.x, Zod 4, Vitest 5 + `convex-test`.

**Spec:** `docs/superpowers/specs/2026-11-28-dashboard-convex-design.md`

## Global Constraints

- Follow `AGENTS.md`: FSD layout, imports point down, thin route files, hooks in `hooks/`, `model/` = types only, slices imported via `index.ts`.
- Read `convex/_generated/ai/guidelines.md` before Convex code; read `node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md` before the proxy.
- Convex file names: letters, digits, `_`, `.` only. Bounded reads only (`.take(500)`), never `.collect()`.
- Every Convex function declares `args` and `returns`; ownership comes from `ctx.auth.getUserIdentity().tokenIdentifier`, never from args.
- `src/mastra/` edits limited to: moving `schemas/job-match.ts`, updating its import sites, `tools/match-job-tool.ts`, `agents/matching-instructions.ts`, and the `job-match-valid` eval/scorer. Mastra files import shared code by **relative path** (not `@/`) so `mastra dev` and Convex can bundle them.
- No secrets in Convex tables or `.env.example` (names only). LLM key stays a server env var.
- Local only: Clerk development instance, Convex dev deployment.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Work on a feature branch, not `main`.

## Review Focus

1. **Client-sent `requestContext` in the `/api/chat` body** — must be ignored; the server-built context wins. → Task 5 Step 4 (curl check).
2. **Save fails (expired/missing token, Convex down)** — the chat still answers with the score. → Task 5 Step 5.
3. **Posting with no company or salary** — saved, shown as "Unknown company". → Task 2 `save` test + Task 3 `topMatches` test.
4. **Unauthenticated or other-account Convex calls** — throw / see nothing of the owner's. → Tasks 2 and 3 tests.
5. **Dashboard renders before Clerk's token is ready** — shows loading, never a "Not authenticated" error. → Task 6 Step 4.

---

### Task 1: Shared job-match schema with `job` block

**Files:**
- Create: `src/shared/schemas/job-match.ts` (moved from `src/mastra/schemas/job-match.ts`, which is deleted)
- Create: `src/shared/schemas/job-match.test.ts`
- Modify imports: `src/mastra/tools/match-job-tool.ts`, `src/mastra/agents/matching-agent.ts`, `src/mastra/scorers/read-job-match.ts`, `src/mastra/scorers/job-match-rules.ts`, `src/mastra/scorers/job-match-scorers.ts`
- Modify: `src/mastra/agents/matching-instructions.ts` ("Required Output" section)
- Modify: `src/entities/job/model/types.ts:1` comment (point to new path)
- Modify: `package.json` — add `"test": "vitest run --exclude src/mastra/evals/**"`

**Interfaces:**
- Produces: `jobMatchSchema` (Zod object) and `type JobMatch`, exported from `src/shared/schemas/job-match.ts`. New field:
  `job: z.object({ title: z.string(), company: z.string().nullable(), workArrangement: z.string(), employmentType: z.string(), salary: z.string().nullable() })`, with `.describe()` on `title`/`workArrangement`/`employmentType` telling the model to write `"Unknown"` when the posting doesn't say. File imports only `zod`.

- [ ] **Step 1: Create a feature branch** — `git switch -c feat/dashboard-convex`.
- [ ] **Step 2: Write failing tests** in `job-match.test.ts`:
  - `accepts a match with a job block` — a full valid fixture with `job: { title: 'Frontend Engineer', company: 'Acme', workArrangement: 'Remote', employmentType: 'Full-time', salary: null }` → `safeParse(...).success === true`.
  - `accepts a null company` — same fixture, `company: null` → success.
  - `rejects a match without a job block` — fixture minus `job` → `success === false`.
- [ ] **Step 3: Run** `npm test -- src/shared/schemas` → FAIL (module not found).
- [ ] **Step 4: Move the schema** with `git mv`, add the `job` block, update the five Mastra imports to relative `../../shared/schemas/job-match`.
- [ ] **Step 5: Update `matching-instructions.ts`** "Required Output": add a `job` object to the example JSON and one rule: extract title, company, work arrangement, employment type, salary from the posting; `company`/`salary` null when absent, other fields `"Unknown"`.
- [ ] **Step 6: Run** `npm test -- src/shared/schemas` → PASS; `npx tsc --noEmit` → no errors.
- [ ] **Step 7: Run the eval gate** `npm run eval` (calls the LLM) → `job-match-valid` passes. If it fails because outputs lack `job`, adjust the instructions, not the schema.
- [ ] **Step 8: Commit** — `feat: shared job-match schema with job details`.

---

### Task 2: Convex schema, auth helper, and `jobMatches.save`

**Files:**
- Install: `convex-helpers`; dev: `convex-test`, `@edge-runtime/vm`
- Create: `vitest.config.ts` — `test.server.deps.inline: ['convex-test']` (default env stays `node` for evals)
- Modify: `convex/schema.ts`, `convex/contracts.ts`
- Create: `convex/lib/auth.ts`, `convex/lib/dedupeKey.ts`, `convex/jobMatches.ts`, `convex/jobMatches.test.ts`
- Delete: `convex/src/` (whole untracked folder)

**Interfaces:**
- Consumes: `jobMatchSchema` from `../src/shared/schemas/job-match`.
- Produces:
  - `requireOwner(ctx: QueryCtx | MutationCtx): Promise<string>` — returns `tokenIdentifier`, throws `Error('Not authenticated')` when no identity.
  - `jobDedupeKey(company: string | null, title: string): string` — `\`${norm(company ?? 'unknown')}|${norm(title)}\`` where `norm` = lowercase, trim, collapse whitespace.
  - `api.jobMatches.save` — mutation, `args: { match: zodToConvex(jobMatchSchema) }`, `returns: v.id('jobMatches')`.
  - Table `jobMatches` = `zodToConvexFields(jobMatchSchema.shape)` + `ownerTokenIdentifier: v.string()`, `dedupeKey: v.string()`, `saved: v.boolean()`, `reviewedAt`/`expiresAt: v.union(v.number(), v.null())`. Indexes: existing two + `by_ownerTokenIdentifier_and_dedupeKey`.
  - `contracts.ts`: delete `jobMatchDetail`, `jobsBrowserData`; keep `jobMatchSummary`; `dashboardData` loses `companion`.

- [ ] **Step 1: Write failing tests** in `convex/jobMatches.test.ts` (top line `// @vitest-environment edge-runtime`; `convexTest(schema, import.meta.glob('./**/!(*.*.*)*.*s'))`; fixture `match()` builds a valid `JobMatch`):
  - `rejects unauthenticated saves` — `t.mutation(api.jobMatches.save, …)` rejects `/Not authenticated/`.
  - `inserts a new match owned by the caller` — `t.withIdentity({ tokenIdentifier: 'owner' })`; stored row has `ownerTokenIdentifier: 'owner'`, `saved: false`, `reviewedAt: null`, `expiresAt: null`.
  - `upserts the same job regardless of case and spacing` — save `company 'Acme', title 'Frontend Engineer', matchScore 70`, then `company ' acme ', title 'frontend  engineer', matchScore 85` → one row, `matchScore 85`, `_creationTime` unchanged.
  - `keeps saved and reviewedAt on re-score` — patch row to `saved: true, reviewedAt: 1`, re-save → both kept.
  - `saves a match with no company` — `company: null` → row stored, `dedupeKey` starts with `unknown|`.
  - `does not merge across owners` — same job saved by `owner` and `other` → two rows.
- [ ] **Step 2: Run** `npm test -- convex` → FAIL.
- [ ] **Step 3: Implement** the files above; delete `convex/src/`. `save` looks up by `by_ownerTokenIdentifier_and_dedupeKey` with `.unique()`; patch only the `jobMatchSchema` fields on hit, insert with app defaults on miss.
- [ ] **Step 4: Run** `npm test -- convex` → PASS; `npx convex dev --once` → pushes without errors.
- [ ] **Step 5: Commit** — `feat(convex): jobMatches table from shared schema with owner-scoped save`.

---

### Task 3: `dashboard.get` query

**Files:**
- Create: `convex/dashboard.ts`, `convex/dashboard.test.ts`

**Interfaces:**
- Consumes: `requireOwner`, `dashboardData` validator, indexes from Task 2.
- Produces: `api.dashboard.get` — query, `args: {}`, `returns: dashboardData` =
  `{ stats: { matchesToReview, newMatchesToday, applications, activeApplications, interviews, savedJobs, savedJobsExpiring }, topMatches: JobMatchSummary[], interviews: Interview[], applications: ApplicationSummary[] }`.

Rules (all owner-scoped, each table read via index with `.take(500)`):
- `topMatches`: `by_ownerTokenIdentifier_and_matchScore`, `.order('desc').take(3)`, mapped to `{ id, title: job.title, company: job.company ?? 'Unknown company', workArrangement, salary, matchScore, eligibility }`.
- `matchesToReview`: `reviewedAt === null`. `newMatchesToday`: `_creationTime >= Date.now() - 86_400_000`.
- `savedJobs`: `saved === true`; `savedJobsExpiring`: `expiresAt` in `[now, now + 7 * 86_400_000]`.
- `applications` stat: count; `activeApplications`: stage not `SAVED`/`CLOSED`; `applications` list: up to 5 non-`CLOSED`, newest first, as `{ id, role, company, stage }`.
- `interviews`: applications whose `interview.startsAt` parses to `>= now`, ascending by `startsAt`, mapped to `{ id, title, company, startsAt, endsAt, timeZone }` (drop `meetingUrl` — the `returns` validator rejects extra fields); `stats.interviews` = that count.

- [ ] **Step 1: Write failing tests** in `convex/dashboard.test.ts` (seed rows with `t.run(ctx => ctx.db.insert(...))`; use `vi.useFakeTimers()` / `vi.setSystemTime` for time cases):
  - `rejects unauthenticated reads`.
  - `returns zeros and empty lists for a new owner`.
  - `only counts the caller's rows` — rows for `other` don't affect `owner`'s result.
  - `returns top 3 matches by score, null company as "Unknown company"` — scores 50/90/70/80 → `[90, 80, 70]`.
  - `counts new today by creation time` — one row inserted 25h ago, one now → `newMatchesToday: 1`.
  - `counts saved and expiring` — saved rows expiring in 3 days, 10 days, null → `savedJobs: 3, savedJobsExpiring: 1`.
  - `lists upcoming interviews in order and skips past ones`.
  - `counts active applications excluding SAVED and CLOSED`.
- [ ] **Step 2: Run** `npm test -- convex/dashboard` → FAIL.
- [ ] **Step 3: Implement** `convex/dashboard.ts`.
- [ ] **Step 4: Run** `npm test -- convex` → PASS; `npx convex dev --once` → OK.
- [ ] **Step 5: Commit** — `feat(convex): dashboard.get query`.

---

### Task 3b: Convex service layer, mappers, and Result helper

Owner-approved restructure (spec §3b). Pure refactor + Result wrapper; behavior otherwise unchanged.

**Files:**
- Create: `convex/lib/result.ts`, `convex/services/dashboard.ts`, `convex/services/jobMatches.ts`, `convex/mappers/jobMatch.ts`, `convex/mappers/application.ts`, `convex/validators/jobMatch.ts`, `convex/validators/application.ts`, `convex/validators/dashboard.ts`
- Modify: `convex/dashboard.ts`, `convex/jobMatches.ts`, `convex/lib/auth.ts`, `convex/schema.ts`, `convex/dashboard.test.ts`, `convex/jobMatches.test.ts`, `AGENTS.md` (Database — Convex section)
- Delete: `convex/contracts.ts` (every export moves to `validators/`, including the unused `setJobSavedArgs`, `createApplicationArgs`, `setApplicationStageArgs`, `setChecklistItemDoneArgs`)

**Interfaces:**
- Produces:
  - `lib/result.ts`: `type ErrorCode = 'UNAUTHENTICATED'`; `type Result<T> = { ok: true; data: T } | { ok: false; error: ErrorCode }`; `ok<T>(data: T)`; `err(error: ErrorCode)`; `resultOf(data: Validator)` → `v.union(v.object({ ok: v.literal(true), data }), v.object({ ok: v.literal(false), error: errorCode }))`.
  - `lib/auth.ts`: `getOwner(ctx: QueryCtx | MutationCtx): Promise<string | null>` (replaces `requireOwner`).
  - `services/dashboard.ts`: `getDashboard(ctx: QueryCtx, owner: string, now: number): Promise<DashboardData>` where `DashboardData = Infer<typeof dashboardData>`.
  - `services/jobMatches.ts`: `saveJobMatch(ctx: MutationCtx, owner: string, match: JobMatch): Promise<Id<'jobMatches'>>`.
  - `mappers/jobMatch.ts`: `toJobMatchSummary(doc: Doc<'jobMatches'>)`; `mappers/application.ts`: `toApplicationSummary(doc: Doc<'applications'>)`, `toInterview(interview: NonNullable<Doc<'applications'>['interview']>)`.
  - Public API: `api.dashboard.get({ now })` → `Result<DashboardData>`; `api.jobMatches.save({ match })` → `Result<Id<'jobMatches'>>`.
- Public handlers contain only: `getOwner` → `err('UNAUTHENTICATED')` if null → service call → `ok(...)`.

- [ ] **Step 1: Update tests first** — unauthenticated cases expect `toEqual({ ok: false, error: 'UNAUTHENTICATED' })`; success cases read `.data` after asserting `ok === true`. Run `npm test -- convex` → FAIL.
- [ ] **Step 2: Implement** the structure above; move logic out of public files unchanged (including the Task 3 deferred minor: read `jobMatches` stats with `.order('desc')` and take `topMatches` as `matches.slice(0, 3)`, dropping the second read).
- [ ] **Step 3: Update `AGENTS.md`** Database — Convex section: replace "Tables, indexes, and validators live in `convex/schema.ts`" and "Data access is a Convex function in `convex/<table>.ts`" with the folder layout and the four rules from spec §3b (thin public functions, services own logic with owner passed in, mappers shape output, `Result` via `ok`/`err`/`resultOf`).
- [ ] **Step 4: Run** `npm test -- convex` → PASS (all prior cases); `npx tsc --noEmit` → clean outside stale `.next/types`; `npx convex dev --once` → OK; `grep -rn "contracts\|requireOwner" convex --include=*.ts | grep -v _generated` → nothing.
- [ ] **Step 5: Commit** — `refactor(convex): service layer, mappers, and Result helper`.

---

### Task 3c: Re-architect `convex/` by feature (AGENTS.md guardrails)

Owner decision: organize by feature, one model file per feature. Pure move — public API, behavior and tests' intent unchanged.

**Target:**
```
convex/
├── schema.ts          # tables, shared validators (exported), indexes
├── http.ts            # recreated: GET /health
├── dashboard.ts       # public: get   (unchanged API)
├── jobMatches.ts      # public: save  (unchanged API)
├── model/
│   ├── dashboard.ts     # getDashboard + toDashboard/toDashboardStats/toUpcomingInterviews/toActiveApplications + DashboardData/DashboardStats/Interview/DashboardInput/DashboardStatsInput + dashboardData validator
│   ├── jobMatches.ts    # saveJobMatch + toJobMatchSummary + jobDedupeKey (private) + JobMatchDoc/JobMatchId + jobMatchInput/jobMatchSummary/setJobSavedArgs validators
│   └── applications.ts  # toApplicationSummary/toInterview + ApplicationDoc/ApplicationInterview + application validators (applicationDetail, applicationSummary, timelineEvent, *Args)
└── lib/
    ├── auth.ts          # getOwner
    └── result.ts        # ok/err/resultOf/Result/ErrorCode
```

**Files:**
- Create: `convex/model/dashboard.ts`, `convex/model/jobMatches.ts`, `convex/model/applications.ts`, `convex/http.ts`
- Modify: `convex/dashboard.ts`, `convex/jobMatches.ts`, `convex/schema.ts`, `convex/dashboard.test.ts`, `convex/jobMatches.test.ts` (imports only), `AGENTS.md` (Folder ownership table + rule 8)
- Delete: `convex/services/`, `convex/mappers/`, `convex/validators/`, `convex/types/`, `convex/lib/dedupeKey.ts`

**Interfaces:** unchanged public API (`api.dashboard.get({ now }) → Result<DashboardData>`, `api.jobMatches.save({ match }) → Result<JobMatchId>`). Type aliases keep their names; still no raw `Doc<>`/`Id<>`/`Infer<>` outside the alias declarations. Validators shared by several features (`eligibility`, `applicationStage`, `nullableString`) may live in `schema.ts` and be imported by model files; model files never import each other circularly (`dashboard` → `jobMatches`, `applications` only).

`convex/http.ts` content (owner's original):
```ts
import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";

const http = httpRouter();

http.route({
    path: "/health",
    method: "GET",
    handler: httpAction(async (ctx, request)=>{
        return new Response(`Hello from ${request.url}`);
    }),
})

export default http;
```

- [ ] **Step 1: Move code** per the target; update imports in public files and tests. Delete emptied folders.
- [ ] **Step 2: Update `AGENTS.md`** Folder ownership table: replace the `services/`, `mappers/`, `validators/`, `types/` rows with one `convex/model/<feature>.ts` row ("Business rules, database helpers, `toSomething` mappers, and type aliases for one feature; receive the owner as an argument"); `schema.ts` row back to "Convex tables, shared validators, and indexes"; `lib/` row: `getOwner`, `result.ts`. Rule 8: "model functions never read auth; `toSomething` mappers shape output; no raw `Doc<>`/`Id<>`/`Infer<>` outside a model file's alias declarations".
- [ ] **Step 3: Verify** `npm test -- convex` → 14/14; `npx tsc --noEmit` → clean outside stale `.next/types`; `npx convex dev --once` → ready; `ls convex` matches the target; `grep -rn "services/\|mappers/\|validators/\|types/" convex --include='*.ts' | grep -v _generated` → nothing; `curl -s "$NEXT_PUBLIC_CONVEX_SITE_URL/health"` → `Hello from …`.
- [ ] **Step 4: Commit** — `refactor(convex): organize by feature per AGENTS.md guardrails`.

---

### Task 3d: Feature folders (owner decision, after Tasks 4–6)

Owner wants true feature folders, split by function type. Pure move; only API paths change.

**Target:**
```
convex/
├── _generated/  auth.config.ts  http.ts  schema.ts
├── lib/            # auth.ts, result.ts, validators.ts (unchanged)
├── dashboard/      # queries.ts (get), model.ts, dashboard.test.ts
├── jobMatches/     # mutations.ts (save), model.ts, jobMatches.test.ts
└── applications/   # model.ts
```
- `convex/dashboard.ts` → `convex/dashboard/queries.ts`; `convex/model/dashboard.ts` → `convex/dashboard/model.ts`; `convex/dashboard.test.ts` → `convex/dashboard/dashboard.test.ts`. Same for `jobMatches` (`mutations.ts`). `convex/model/applications.ts` → `convex/applications/model.ts`. Delete `convex/model/`.
- API paths: `api.dashboard.get` → `api.dashboard.queries.get`; `api.jobMatches.save` → `api.jobMatches.mutations.save`. Update every caller (`src/views/dashboard/**`, `src/mastra/tools/match-job-tool.ts`, tests, types derived via `FunctionReturnType`).
- `schema.ts` imports feature validators from `./applications/model` (direction stays schema → feature model → lib).
- AGENTS.md: folder table rows become `convex/<feature>/queries.ts` · `mutations.ts` · `actions.ts` (public, thin), `convex/<feature>/model.ts` (logic, mappers, type aliases, validators), tests beside them as `<feature>.test.ts`; rule 8 and the Auth/Client sections use the new API paths.
- Verify: `npx convex codegen` (push can't run until `CLERK_JWT_ISSUER_DOMAIN` exists), `npm test` all pass, `npx tsc --noEmit` clean outside `.next/`, `grep -rn "api\.dashboard\.get\|api\.jobMatches\.save\|convex/model" src convex AGENTS.md --include='*.ts' --include='*.tsx' --include='*.md' | grep -v _generated` → nothing.
- Commit: `refactor(convex): feature folders`.

---

### Task 3e: `model.ts` = types, validators, contracts only (owner decision)

Owner rule: model files hold no functions. DB reads/writes live in the feature's `queries.ts` / `mutations.ts`; `toSomething` mappers live in the feature's `mappers.ts`. Behavior and public API unchanged.

**Target:**
- `convex/dashboard/queries.ts`: `get` public query + the owner-scoped reads (from `getDashboard`), then `toDashboard(...)`. Non-exported helper allowed (`readDashboardRows(ctx, owner)`).
- `convex/dashboard/mappers.ts`: `toDashboard`, `toDashboardStats`, `toUpcomingInterviews`, `toActiveApplications` + their constants.
- `convex/dashboard/model.ts`: `dashboardData` validator + `DashboardData`, `DashboardStats`, `Interview`, `DashboardInput`, `DashboardStatsInput` types. No functions.
- `convex/jobMatches/mutations.ts`: `save` public mutation + upsert logic (from `saveJobMatch`) + private `jobDedupeKey`.
- `convex/jobMatches/mappers.ts`: `toJobMatchSummary`.
- `convex/jobMatches/model.ts`: `jobMatchInput`, `jobMatchSummary`, `eligibility`, `setJobSavedArgs` validators + `JobMatchDoc`, `JobMatchId` types. No functions.
- `convex/applications/mappers.ts`: `toApplicationSummary`, `toInterview`.
- `convex/applications/model.ts`: application validators + `ApplicationDoc`, `ApplicationInterview`. No functions.
- AGENTS.md Convex folder table: `<feature>/model.ts` = "types, validators, and contracts only — no functions"; add `<feature>/mappers.ts` = "`toSomething` functions that shape returned objects"; `queries.ts`/`mutations.ts` = "public functions and their database reads/writes". Rule 8: handler = `getOwner` → `err('UNAUTHENTICATED')` → reads/writes → mapper → `ok(...)`; model files contain no functions.
- Verify: `npm test` all pass; `npx tsc --noEmit` clean outside `.next/`; `grep -nE "^export (async )?function|=> *\{|function " convex/*/model.ts` → nothing; `_generated/api.d.ts` module keys updated by hand for new `*/mappers` files (codegen blocked without Clerk env).
- Commit: `refactor(convex): model files hold types and validators only`.

---

### Task 4: Owner-only login (Clerk)

**Files:**
- Install: `@clerk/nextjs`
- Create: `convex/auth.config.ts` — `{ providers: [{ domain: process.env.CLERK_JWT_ISSUER_DOMAIN, applicationID: 'convex' }] }`
- Create: `src/app/_providers/AppProviders.tsx` — `'use client'`; `ClerkProvider` → `ConvexProviderWithClerk` (`useAuth` from `@clerk/nextjs`) with a module-level `ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!)`
- Modify: `src/app/layout.tsx` — wrap `children` in `AppProviders`
- Create: `src/proxy.ts` — `clerkMiddleware`; public = `/sign-in(.*)` only; signed-out page → `redirectToSignIn()`; signed-out `/api/*` → 401; `userId !== process.env.OWNER_CLERK_USER_ID` → 403. Matcher per Clerk's Next 16 docs (includes `/api`).
- Create: `src/app/sign-in/[[...sign-in]]/page.tsx` (thin re-export) + `src/views/sign-in/{index.ts,ui/SignInPage.tsx}` rendering Clerk `<SignIn />` centered, styled per `DESIGN.md`
- Modify: `.env.example` — add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=`, `CLERK_SECRET_KEY=`, `OWNER_CLERK_USER_ID=`, and a comment that `CLERK_JWT_ISSUER_DOMAIN` is set with `npx convex env set`

**Interfaces:**
- Produces: authenticated `ConvexReactClient` context for `useQuery`/`useConvexAuth`; server routes can call `auth()` from `@clerk/nextjs/server`.

- [ ] **Step 1: Owner setup (human, use `mattpocock-skills:wizard` if helpful):** create Clerk dev app; restricted sign-up with owner email; activate Convex integration; put keys in `.env.local`; `npx convex env set CLERK_JWT_ISSUER_DOMAIN …`; sign in once and copy the user id into `OWNER_CLERK_USER_ID`.
- [ ] **Step 2: Implement** the files above.
- [ ] **Step 3: Verify** with `npm run dev`:
  - Private window → `/dashboard` redirects to `/sign-in`.
  - `curl -i localhost:3000/api/chat` → `401`; `curl -i localhost:3000/api/agents` → `401`.
  - Signed in as owner → `/dashboard` loads (still demo data).
- [ ] **Step 4:** `npx tsc --noEmit` and `npm run lint` → clean. `npx convex dev --once` → OK.
- [ ] **Step 5: Commit** — `feat(auth): owner-only Clerk login for app and API routes`.

---

### Task 5: Agent auto-saves matches

**Files:**
- Create: `src/shared/api/convex/index.ts` (delete `.gitkeep`)
- Modify: `src/app/api/chat/route.ts`
- Modify: `src/mastra/tools/match-job-tool.ts`

**Interfaces:**
- Consumes: `api.jobMatches.save` (Task 2), Clerk `auth()` (Task 4).
- Produces:
  - `src/shared/api/convex/index.ts` exports `api` (re-export from `../../../../convex/_generated/api`) and `createConvexHttpClient(token: string): ConvexHttpClient` (new client per call, `setAuth(token)`).
  - Request-context key `'getConvexToken'`: `() => Promise<string | null>`.

- [ ] **Step 1: Spike (throwaway)** — in the route, put `getConvexToken = () => auth().then(a => a.getToken({ template: 'convex' }))` into a `RequestContext` (`@mastra/core/request-context`); in the tool, log whether calling it after the stream starts returns a token. If it returns `null`/throws, stop and switch to the spec's fallback (`CONVEX_AGENT_SECRET` + `OWNER_TOKEN_IDENTIFIER`); report which path was taken before continuing.
- [ ] **Step 2: Implement the route** — build `requestContext` server-side and pass `params: { ...params, requestContext, memory: {...} }` so it overrides any body value. GET handler unchanged (proxy guards it).
- [ ] **Step 3: Implement the tool** — `execute: async (input, { abortSignal, requestContext })`: score as today; then `try { token = await requestContext?.get('getConvexToken')?.(); if (!token) console.warn(...) else { const result = await createConvexHttpClient(token).mutation(api.jobMatches.save, { match }); if (!result.ok) console.warn('match save failed', result.error) } } catch (e) { console.error('match save failed', e) }`; always `return match`. Import shared code by relative path.
- [ ] **Step 4: Verify the override** — signed-in session cookie, `POST /api/chat` with a body containing `"requestContext": {"getConvexToken": "x"}` → match still saves under the owner (row in Convex dashboard), no error.
- [ ] **Step 5: Verify failure path** — temporarily make `getConvexToken` return `null` → chat still shows the score; warning logged; no row. Revert.
- [ ] **Step 6: Verify happy path** — paste a real posting in `/chat` → one `jobMatches` row with `job.title`/`job.company` filled; paste it again → still one row, updated score.
- [ ] **Step 7:** `npx tsc --noEmit`, `npm run lint`, `npm test` → clean.
- [ ] **Step 8: Commit** — `feat(agent): auto-save scored jobs to Convex as the owner`.

---

### Task 6: Dashboard reads live data

**Files:**
- Modify: `src/views/dashboard/hooks/useDashboard.ts`, `src/views/dashboard/model/types.ts`, `src/views/dashboard/ui/DashboardPage.tsx`, `src/views/dashboard/ui/TopMatches.tsx` (empty copy)
- Create: `src/views/dashboard/config/companion.ts`, `src/views/dashboard/ui/DashboardSkeleton.tsx`
- Delete: `src/views/dashboard/config/demoData.ts`

**Interfaces:**
- Consumes: `api.dashboard.get` via `@/shared/api/convex`.
- Produces:
  - `type DashboardData = Extract<FunctionReturnType<typeof api.dashboard.get>, { ok: true }>['data']` (in `model/types.ts`; `DashboardStats` = `DashboardData['stats']`). `isDemo` and `companion` removed.
  - `useDashboard(): { status: 'loading' } | { status: 'error' } | { status: 'ready'; data: DashboardData }` — `const [now] = useState(() => Date.now())` (stable per mount; never `Date.now()` per render), `useQuery(api.dashboard.get, isAuthenticated ? { now } : 'skip')` with `useConvexAuth()`; `undefined` → loading, `ok: false` → error.
  - `DashboardPage` error state: short message "Couldn't load your dashboard. Try signing in again." with a link to `/sign-in`.
  - `COMPANION_TIP: string`, `COMPANION_QUICK_ACTIONS: string[]` in `config/companion.ts` (move the current quick actions; tip: `"Paste a job posting into chat and I'll score it against your profile. Scored jobs show up here automatically."`).

- [ ] **Step 1: Implement** the hook, types and config.
- [ ] **Step 2: Update `DashboardPage`** — `loading` → `<DashboardSkeleton />`, `error` → the error state (stat-card and panel placeholders per `DESIGN.md`); drop `DemoDataTag`; header description: `newMatchesToday > 0 ? \`Your agent found ${n} new match${n === 1 ? '' : 'es'} in the last 24 hours.\` : 'No new matches in the last 24 hours.'`; `AICompanion` gets config values.
- [ ] **Step 3: Update `TopMatches` empty copy** to `No matches yet. Paste a job into chat to score it.` with "chat" linking to `/chat`.
- [ ] **Step 4: Verify** with `npm run dev`, signed in:
  - Hard refresh `/dashboard` → skeleton then data; no "Not authenticated" in console.
  - Empty Convex data → zeros + empty states, no demo values anywhere.
  - Keep `/dashboard` open in one tab, score a job in `/chat` in another → top matches and "Matches to review" update without refresh.
- [ ] **Step 5:** `npx tsc --noEmit`, `npm run lint`, `npm test` → clean; `grep -rn "DEMO_DASHBOARD\|isDemo" src/views/dashboard` → nothing.
- [ ] **Step 6: Commit** — `feat(dashboard): live Convex data with loading and empty states`.
