<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Job Hunt Agent — project rules

Next.js App Router + Feature-Sliced Design (see the global `dev-standards` skill).
These rules win over the skill where they differ.

## Ownership

- `src/mastra/` — **owned by the human architect.** Agents, tools, and workflows
  live here. Do not create or edit files in it unless explicitly asked.
  (The AI sessions / own key / Knowledge work edited it, `src/mastra/{models,knowledge}`
  included, with the owner's permission.)
- Everything else under `src/` — Next.js app, owned by the coding agent.
- Next.js talks to Mastra **server-side only**: route handlers in `src/app/api/`
  or server actions in a feature's `api/` segment. Client code never imports
  `@/mastra`.

## Layout

```text
src/
├── app/        # Next router + FSD app layer: layout, providers, globals.css
│   ├── (workspace)/            # signed-in app routes
│   │   ├── dashboard/page.tsx  # thin: re-exports @/views/dashboard
│   │   ├── jobs/page.tsx
│   │   └── applications/page.tsx
│   ├── sign-in/                # public Clerk sign-in route
│   └── api/                    # route handlers (Mastra entry points)
│       ├── _lib/               # private: guardSignedIn/guardUserId, modelKeyStore, convexToken
│       ├── model-keys/         # save, remove, reorder the user's own model keys
│       ├── chat/threads/       # per-user chat threads (list, create, rename, delete)
│       ├── brain/resume/       # resume upload, replace, remove (syncs into Knowledge)
│       └── [...mastra]/        # raw Mastra API: dev only, 404 in production
├── proxy.ts    # Clerk middleware (Next 16 proxy): guards every route via decideAccess
├── views/      # FSD "pages" layer (renamed: src/pages = Next Pages Router)
├── widgets/    # screen sections
├── features/   # user actions (mutations, forms)
├── entities/   # job, resume, company, application
├── shared/     # api/convex (clients + generated api re-export), schemas (Zod),
│               # lib (pure helpers, decideAccess), ui (domain-free kit)
└── mastra/     # human-owned — see Ownership; models/ (key resolution), knowledge/ (brain)
convex/         # Convex backend (repo root, outside FSD): schema.ts, queries,
                # mutations, actions; _generated/ is CLI output — never edit
```

Imports point down only: `app → views → widgets → features → entities → shared`.

- Route files in `src/app/**/page.tsx` stay thin: re-export the view, plus
  route-only exports (`metadata`, `generateMetadata`, params handling).
- Private app-layer folders use an underscore (`src/app/_providers/`) so Next
  does not treat them as routes.
- Slices are imported through their `index.ts`. Delete a `.gitkeep` once the
  folder has real files.
- Segments: `ui/` components, `hooks/` every `use*` hook, `lib/` pure
  functions, `config/` constants and demo data, `model/` types only. Hooks
  never go in `model/`.

## Auth

- Clerk login; any signed-in user is allowed. Who can sign up is controlled in Clerk
  (Configure → Restrictions → Sign-up mode: Restricted, owner's email only).
  `src/proxy.ts` plus the pure `decideAccess` guard every route.
- Every `/api` handler also calls `guardSignedIn` (`src/app/api/_lib/`) before doing work.
- Convex functions get the owner only through `getOwner(ctx)`.
- The chat route passes Mastra a server-built `RequestContext` holding a
  `getConvexToken` getter (never a token string); tools call it on demand.
- Model keys are the user's own, kept in Clerk private metadata
  (`src/app/api/_lib/modelKeyStore.ts`). Routes give Mastra a `getModelKeys` getter on
  the `RequestContext`, never key strings. `GOOGLE_GENERATIVE_AI_API_KEY` in local `.env`
  is a dev-only fallback (evals, Studio); the deployed app never reads it.

## AI memory

- Mastra Knowledge is alpha and does not guarantee isolation between users. Do not open
  sign-ups beyond the owner until that is addressed.
- The resume is a template page in Knowledge: you can empty it, not remove it.

## Design system

- `DESIGN.md` (repo root) is the visual source of truth: tokens in its YAML
  frontmatter, rules in the body, and a copy-paste "Implementation Prompt" at
  the end. Read it before building or restyling any UI.
- `.superdesign/` holds the source drafts and screenshots. Where a draft
  disagrees with `DESIGN.md`, `DESIGN.md` wins.
- `.impeccable/design.json` is a generated sidecar; regenerate it when
  `DESIGN.md` changes, never edit it by hand.

## Database — Convex

Convex is the app database. No Supabase/Postgres client in app code. (Mastra's
own memory/trace storage is configured in `src/mastra/` and is separate.)

### Convex architecture guardrails

#### Folder ownership

| Path | Responsibility |
|---|---|
| `src/app/` | Next.js routes, layouts, and page composition (thin — see Layout) |
| `src/views/`, `src/features/`, `src/entities/` | UI, forms, and client-side state, per the FSD Layout above |
| `convex/<feature>/queries.ts` · `mutations.ts` · `actions.ts` | Public functions and their database reads/writes (one file per function type), plus small internal functions that belong to it |
| `convex/<feature>/mappers.ts` | `toSomething` functions that shape returned objects |
| `convex/<feature>/model.ts` | Types, validators, and contracts only — no functions |
| `convex/<feature>/<feature>.test.ts` | Tests beside the feature they cover |
| `convex/lib/` | Shared backend helpers: authentication (`getOwner`), `result.ts` (`ok`/`err`/`resultOf`), `validators.ts` for cross-feature primitives |
| `convex/integrations/<provider>/` | One folder per external provider: `<provider>.ts` (requests + parsing), `model.ts` (response contracts: Zod schemas and aliases only), `mappers.ts` (provider shape → our input) |
| `convex/schema.ts` | Convex tables and indexes (imports feature validators from `<feature>/model`) |
| `convex/http.ts` and `convex/crons.ts` | HTTP routing and recurring schedules |
| `convex/_generated/` | Convex-generated API references and types. Regenerate these through Convex tooling; never edit. |

#### Rules for changes

1. **Organize by feature.** Start with one Convex entry-point file per feature. Extract a plain TypeScript helper when logic is reused or the handler becomes hard to follow. Add a new layer only when it has a clear responsibility that existing modules cannot cover.

2. **Validate and authorize at the backend boundary.** Give every public Convex function runtime `args` validators. For private data or operations, derive the caller's identity from `ctx.auth` and check ownership, membership, and role as applicable. A client-supplied `userId`, `organizationId`, or record ID is input to validate, never proof of access. Enforce business rules on the backend even when the UI checks them.

3. **Choose the function type by what it does.** Use a `query` for reads, a `mutation` for transactional database writes, an `action` for external API calls, and an `httpAction` for incoming HTTP requests. An action reads and writes Convex data through queries and mutations. Verify webhook authenticity before processing the event.

4. **Keep related database writes in one mutation.** If multiple writes must succeed together, perform them in the same mutation and call plain TypeScript helpers with its `ctx`. For external workflows that can be retried or receive duplicate events, use a stable identifier to prevent duplicate writes or side effects.

5. **Keep backend-only operations internal.** Use `internalQuery`, `internalMutation`, and `internalAction` for scheduled jobs and backend-only operations. Reference them through `internal.*`. Inside a query or mutation, use plain helpers for shared logic in the same execution context.

6. **Bound database reads.** Use indexes that match common lookup and tenant-scoping patterns. Paginate or explicitly limit collections that grow over time. Use `.collect()` only when the result set is predictably small.

7. **Keep Next.js thin.** Use the generated `api` references from the frontend. Call Convex directly when a Convex function already provides the operation. Add a Next.js route handler or server action when it owns a distinct responsibility, such as handling a Next.js-specific server flow.

8. **Public functions are thin and return a `Result`.** Handler body: `getOwner` → `err('UNAUTHENTICATED')` if null → reads/writes → mapper → `ok(...)`. Declare `args` and `returns: resultOf(validator)`. Model files contain no functions; helpers never read auth; `toSomething` mappers shape output; no raw `Doc<>`/`Id<>`/`Infer<>` outside a model file's alias declarations. Queries never read the wall clock — pass `now` as an argument.
   Exception: a paginated query (read by `usePaginatedQuery`) returns the raw
   `paginationResultValidator(item)` shape, because the hook requires it. Signed-out
   callers get an empty, finished page; the client skips the query until signed in.

#### Client and server access

- `src/shared/api/convex/` is the single import point: it re-exports `api`
  from `convex/_generated` and exports `createConvexHttpClient(token)` (a new
  client per call) for non-React server code. Slices import
  `@/shared/api/convex`, never `convex/_generated` directly.
- Client components read with `useQuery` / write with `useMutation` from
  `convex/react`, inside an entity's or feature's `hooks/` segment.
  `ConvexProvider` (with `ConvexReactClient`) lives in `src/app/_providers/`.
- Server components, route handlers, and server actions use `fetchQuery` /
  `fetchMutation` / `preloadQuery` from `convex/nextjs`.
- Mastra tools call Convex through `createConvexHttpClient(token)` in
  `src/shared/api/convex/`.
- Env: `NEXT_PUBLIC_CONVEX_URL` (client + server), `CONVEX_DEPLOYMENT` (CLI).
  `npx convex dev` writes both to `.env.local` and regenerates `_generated/`.
  Next also needs `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`,
  `NEXT_PUBLIC_CLERK_SIGN_IN_URL`. Convex env
  (`npx convex env set`) needs `CLERK_JWT_ISSUER_DOMAIN` and `FREEHIRE_QUERIES`
  (comma-separated job search keywords for the 6-hourly freehire cron).

<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->
