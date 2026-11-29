# Freehire contracts split — report

**Summary:** `freehire.ts` no longer holds its own contracts. The freehire
integration is now a folder like every feature: the Zod schemas and aliases
live in `model.ts`, the mapping in `mappers.ts`, and `freehire.ts` keeps only
the API call and parsing. Behavior is unchanged.

## Files

```text
convex/integrations/freehire/        # was two flat files in convex/integrations/
├── model.ts          # new: freehireWorkMode, freehireEnrichment, freehireJob, freehireEnvelope + FreehireJob, FetchFn
├── mappers.ts        # new: toJobPostingInput (moved out of freehire.ts)
├── freehire.ts       # moved; now imports its contracts and mapper
└── freehire.test.ts  # moved; import paths fixed, FetchFn now imported from model.ts
convex/jobPostings/actions.ts        # import path → ../integrations/freehire/freehire
AGENTS.md                            # folder table: integrations are one folder per provider
```

## Most important code

### `convex/integrations/freehire/model.ts:15` — the contract for one freehire job

```ts
export const freehireJob = z.object({
  public_slug: z.string().min(1),
  ...
  work_mode: freehireWorkMode.nullish().catch(null),
  enrichment: freehireEnrichment.nullish(),
  ...
  apply_url: z.httpUrl(),
  posted_at: z.string().refine((value) => Number.isFinite(Date.parse(value))),
});
```

Everything we accept from freehire is decided here. `apply_url` still only
lets http(s) links through. The nested `enrichment` object is now its own
named schema, so nothing is written inline.

### `convex/integrations/freehire/freehire.ts:1` — imports only, no contracts

```ts
import type { ParsedPostings } from '../../jobPostings/model';
import { toJobPostingInput } from './mappers';
import {
  freehireEnvelope,
  freehireJob,
  type FetchFn,
} from './model';
```

This file now only builds the URL, calls the API with the 15 s timeout, and
parses the response.

### `convex/integrations/freehire/mappers.ts:4` — freehire shape → our shape

`toJobPostingInput(job: FreehireJob): JobPostingInput`, unchanged, now beside
the other `toSomething` mappers by convention.

## Verified

- `npm test` → 60/60 pass, with no test changes beyond import paths
- `npx tsc --noEmit` → only the old `.next/types/validator.ts` errors
- `npx eslint convex` → 0 errors (4 warnings, all in `convex/_generated/`)
- `npx convex dev --once` → deployed to dev

## For you

- The test still declares fixture-only types (`RawJob`, `FetchCall`,
  `Envelope`). They describe test data, including deliberately broken jobs,
  so I left them in the test. Say if you want them moved too.
- Adding the next provider follows the same shape:
  `convex/integrations/<provider>/{<provider>.ts, model.ts, mappers.ts, <provider>.test.ts}`.
