import { CHAT_ERROR_CODES, type ChatErrorCode } from '../config/chatErrorCodes';

/** True when a stream error or tripwire reason is one of the fixed chat error codes. */
export function isChatErrorCode(value: string): value is ChatErrorCode {
  return (CHAT_ERROR_CODES as readonly string[]).includes(value);
}
