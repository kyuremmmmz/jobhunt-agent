// Relative imports: vitest has no `@/` alias.
import {
  APPROVAL_NOT_FOUND,
  KEY_STORE_UNAVAILABLE,
  NO_MODEL_KEY,
  PROMPT_INJECTION_BLOCKED,
  type ChatErrorCode,
} from '../../../shared/config/chatErrorCodes';

export type ChatErrorView = {
  text: string;
  showRetry: boolean;
  showSettingsLink: boolean;
};

type ErrorCopy = (providerLabel: string) => ChatErrorView;

/** Every code the chat has copy for; a new stream code fails to compile until it gets copy. */
type KnownCode =
  | ChatErrorCode
  | typeof NO_MODEL_KEY
  | typeof KEY_STORE_UNAVAILABLE
  | typeof PROMPT_INJECTION_BLOCKED
  | typeof APPROVAL_NOT_FOUND;

function view(text: string, showRetry: boolean, showSettingsLink: boolean): ChatErrorView {
  return { text, showRetry, showSettingsLink };
}

// Copy is fixed by the spec's "Errors and fallbacks" table.
const COPY: Record<KnownCode, ErrorCopy> = {
  [NO_MODEL_KEY]: () => view('Add your AI key in Settings to start chatting', false, true),
  MODEL_KEY_REJECTED: () => view('Your AI key was rejected. Update it in Settings.', false, true),
  MODEL_RATE_LIMITED: (provider) =>
    view(`${provider} says you're out of quota or sending too fast. Check your plan or try again later.`, true, false),
  MODEL_UNAVAILABLE: (provider) => view(`${provider} didn't respond. Try again.`, true, false),
  [KEY_STORE_UNAVAILABLE]: () => view("Couldn't load your AI key. Try again.", true, false),
  [PROMPT_INJECTION_BLOCKED]: () =>
    view(
      "That message looked like an attempt to change the assistant's instructions, so it wasn't sent. Rephrase it and try again.",
      false,
      false,
    ),
  // A stale Approve / Decline: retrying would send the same dead answer again.
  [APPROVAL_NOT_FOUND]: () =>
    view('That request is no longer waiting for an answer. Ask again if you still want it.', false, false),
};

const UNKNOWN_ERROR = view("The assistant couldn't respond. Your message was kept.", true, false);

function isKnownCode(code: string): code is KnownCode {
  return Object.hasOwn(COPY, code);
}

/** What the chat shows for a request, stream, or guard error code. `providerLabel` names the primary key's provider. */
export function chatErrorText(code: string, providerLabel: string): ChatErrorView {
  if (!isKnownCode(code)) return UNKNOWN_ERROR;
  return COPY[code](providerLabel);
}
