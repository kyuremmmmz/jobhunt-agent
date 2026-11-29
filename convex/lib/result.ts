import { v, type Infer, type Validator } from 'convex/values';

const errorCode = v.union(
  v.literal('UNAUTHENTICATED'),
  // Missing, or owned by someone else: never reveal which.
  v.literal('NOT_FOUND'),
  v.literal('INVALID_FILE'),
  v.literal('INVALID_INPUT'),
);

export type ErrorCode = Infer<typeof errorCode>;
export type Result<T> = { ok: true; data: T } | { ok: false; error: ErrorCode };

export const ok = <T>(data: T): Result<T> => ({ ok: true, data });
export const err = (error: ErrorCode): Result<never> => ({ ok: false, error });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const resultOf = <T extends Validator<any, 'required', any>>(data: T) =>
  v.union(v.object({ ok: v.literal(true), data }), v.object({ ok: v.literal(false), error: errorCode }));
