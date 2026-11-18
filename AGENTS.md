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
├── shared/     # api/supabase (clients), ui (domain-free kit)
└── mastra/     # human-owned — see Ownership
```

Imports point down only: `app → views → widgets → features → entities → shared`.

- Route files in `src/app/**/page.tsx` stay thin: re-export the view, plus
  route-only exports (`metadata`, `generateMetadata`, params handling).
- Private app-layer folders use an underscore (`src/app/_providers/`) so Next
  does not treat them as routes.
- Supabase clients live once in `src/shared/api/supabase/`; Mastra tools may
  import them from there.
- Slices are imported through their `index.ts`. Delete a `.gitkeep` once the
  folder has real files.
