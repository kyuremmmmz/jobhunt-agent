/**
 * Fixed codes the chat sends the browser instead of provider error text.
 * One list for both sides: Mastra (src/mastra/models/chatErrorCode.ts) and the chat view import it from here.
 */

/** Stream codes: a model call failed (stream `error` part or guard `data-tripwire` reason). */
export const CHAT_ERROR_CODES = ['MODEL_KEY_REJECTED', 'MODEL_RATE_LIMITED', 'MODEL_UNAVAILABLE'] as const;

export type ChatErrorCode = (typeof CHAT_ERROR_CODES)[number];

/** `/api/chat` answers 409 with this before any model call when no key is saved. */
export const NO_MODEL_KEY = 'NO_MODEL_KEY';

/** `/api/chat` and `/api/model-keys` answer 503 with this when Clerk can't be reached. */
export const KEY_STORE_UNAVAILABLE = 'KEY_STORE_UNAVAILABLE';

/** Guard `data-tripwire` reason when a message looks like an injection and has no safe rewrite. */
export const PROMPT_INJECTION_BLOCKED = 'PROMPT_INJECTION_BLOCKED';

/** `/api/chat` answers 404 with this when an Approve / Decline names a run that is no longer waiting. */
export const APPROVAL_NOT_FOUND = 'APPROVAL_NOT_FOUND';
