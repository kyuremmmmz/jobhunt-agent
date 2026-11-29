export const CHAT_ERROR_CODES = ['MODEL_KEY_REJECTED', 'MODEL_RATE_LIMITED', 'MODEL_UNAVAILABLE'] as const;

export type ChatErrorCode = (typeof CHAT_ERROR_CODES)[number];

type ErrorLike = {
  statusCode?: unknown;
  status?: unknown;
  responseBody?: unknown;
  message?: unknown;
  cause?: unknown;
  lastError?: unknown;
};

type ErrorFacts = {
  status: number | undefined;
  mentionsInvalidKey: boolean;
};

const KEY_REJECTED_STATUSES = [401, 403];
const RATE_LIMITED_STATUS = 429;
const BAD_REQUEST_STATUS = 400;
const GOOGLE_INVALID_KEY_REASON = 'API_KEY_INVALID';
const MAX_CAUSE_DEPTH = 5;

function statusOf(error: ErrorLike): number | undefined {
  if (typeof error.statusCode === 'number') return error.statusCode;
  if (typeof error.status === 'number') return error.status;
  return undefined;
}

function mentionsInvalidKey(error: ErrorLike): boolean {
  const { responseBody, message } = error;
  return [responseBody, message].some(
    (text) => typeof text === 'string' && text.includes(GOOGLE_INVALID_KEY_REASON),
  );
}

/** Walks error -> cause / lastError: first HTTP status found, and whether any level names a bad key. */
function readErrorFacts(error: unknown): ErrorFacts {
  const facts: ErrorFacts = { status: undefined, mentionsInvalidKey: false };
  let current: unknown = error;
  for (let depth = 0; depth < MAX_CAUSE_DEPTH; depth += 1) {
    if (typeof current !== 'object' || current === null) break;
    const node = current as ErrorLike;
    facts.status ??= statusOf(node);
    facts.mentionsInvalidKey ||= mentionsInvalidKey(node);
    current = node.cause ?? node.lastError;
  }
  return facts;
}

/**
 * Maps a provider/model error to a fixed code for the client. Never returns the error's text,
 * since provider errors can carry request details.
 */
export function toChatErrorCode(error: unknown): ChatErrorCode {
  const { status, mentionsInvalidKey: invalidKey } = readErrorFacts(error);
  if (status !== undefined && KEY_REJECTED_STATUSES.includes(status)) return 'MODEL_KEY_REJECTED';
  // Google answers a bad key with 400 + API_KEY_INVALID instead of 401/403.
  if (status === BAD_REQUEST_STATUS && invalidKey) return 'MODEL_KEY_REJECTED';
  if (status === RATE_LIMITED_STATUS) return 'MODEL_RATE_LIMITED';
  return 'MODEL_UNAVAILABLE';
}

/** True when a stream error or tripwire reason is one of the fixed chat error codes. */
export function isChatErrorCode(value: string): value is ChatErrorCode {
  return (CHAT_ERROR_CODES as readonly string[]).includes(value);
}
