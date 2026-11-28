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
- Everything else under `src/` — Next.js app, owned by the coding agent.
- Next.js talks to Mastra **server-side only**: route handlers in `src/app/api/`
  or server actions in a feature's `api/` segment. Client code never imports
  `@/mastra`.

## Layout

```text
src/
├── app/        # Next router + FSD app layer: layout, providers, globals.css
│   ├── dashboard/page.tsx      # thin: re-exports @/views/dashboard
│   ├── jobs/page.tsx
│   ├── applications/page.tsx
│   └── api/                    # route handlers (Mastra entry points)
├── views/      # FSD "pages" layer (renamed: src/pages = Next Pages Router)
├── widgets/    # screen sections
├── features/   # user actions (mutations, forms)
├── entities/   # job, resume, company, application
├── shared/     # api/convex (clients + generated api re-export), ui (domain-free kit)
└── mastra/     # human-owned — see Ownership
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

- Layout under `convex/`: `schema.ts` (tables, indexes), `<table>.ts` public
  functions, `services/` logic, `mappers/` doc-to-DTO shaping, `types/` shared
  type aliases (doc aliases + DTO types), `validators/`
  shared `v` validators, `lib/` helpers (`auth`, `result`). Every function
  declares `args` and `returns` with `v` validators.
- Rules:
  1. Public functions stay thin: `getOwner` -> `err('UNAUTHENTICATED')` if
     null -> service call -> `ok(...)`. `query` for reads, `mutation` for
     writes, `action` only for external calls (fetch, LLMs); use `internal*`
     variants for anything the browser must not call.
  2. Services own the logic and receive the owner as an argument; they never
     read auth themselves.
  3. Mappers shape and compute the returned object from DB docs; services only
     read/write.
  4. Every public function returns `Result<T>` via `ok`/`err` from
     `lib/result.ts`, with `returns: resultOf(validator)`.
- `src/shared/api/convex/` is the single import point: it re-exports `api`
  (and `internal`, server-only) from `convex/_generated` and holds the
  `ConvexHttpClient` for non-React server code. Slices import
  `@/shared/api/convex`, never `convex/_generated` directly.
- Client components read with `useQuery` / write with `useMutation` from
  `convex/react`, inside an entity's or feature's `hooks/` segment.
  `ConvexProvider` (with `ConvexReactClient`) lives in `src/app/_providers/`.
- Server components, route handlers, and server actions use `fetchQuery` /
  `fetchMutation` / `preloadQuery` from `convex/nextjs`.
- Mastra tools call Convex through the `ConvexHttpClient` in
  `src/shared/api/convex/`.
- Env: `NEXT_PUBLIC_CONVEX_URL` (client + server), `CONVEX_DEPLOYMENT` (CLI).
  `npx convex dev` writes both to `.env.local` and regenerates `_generated/`.

<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->
