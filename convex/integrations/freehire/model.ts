import { z } from 'zod';

// freehire response contracts. Types and schemas only: no functions.

export const freehireWorkMode = z.enum([
  'remote',
  'hybrid',
  'onsite',
]);

export const freehireEnrichment = z.object({
  employment_type: z.string().nullish(),
});

export const freehireJob = z.object({
  public_slug: z.string().min(1),
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().nullish(),
  countries: z.array(z.string()).nullish(),
  work_mode: freehireWorkMode.nullish().catch(null),
  enrichment: freehireEnrichment.nullish(),
  skills: z.array(z.string()).nullish(),
  // http(s) only: this URL becomes a link in the app, so javascript:/data: must never pass.
  apply_url: z.httpUrl(),
  posted_at: z.string().refine((value) => Number.isFinite(Date.parse(value))),
});

// Items stay unknown here so one bad job is skipped instead of failing the whole page.
export const freehireEnvelope = z.object({
  data: z.array(z.unknown()),
});

export type FreehireJob = z.infer<typeof freehireJob>;
export type FetchFn = typeof fetch;
