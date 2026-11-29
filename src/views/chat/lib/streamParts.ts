// Relative imports: vitest has no `@/` alias.
import { MODEL_SWITCH_PART, TRIPWIRE_PART } from '../../../shared/config/chatStreamParts';
import type { ModelSwitchData, TripwireData } from '../../../shared/model/chatStream';

/** Any UI message part or stream data part; only `type` and `data` are read. */
type PartLike = {
  type: string;
  data?: unknown;
};

function hasStringFields<K extends string>(data: unknown, fields: K[]): data is Record<K, string> {
  if (typeof data !== 'object' || data === null) return false;
  const record = data as Record<string, unknown>;
  return fields.every((field) => typeof record[field] === 'string');
}

/** The reason of a `data-tripwire` part (a chat error code, or the guard's block reason); else null. */
export function tripwireReasonOf(part: PartLike): string | null {
  if (part.type !== TRIPWIRE_PART) return null;
  return hasStringFields<keyof TripwireData>(part.data, ['reason']) ? part.data.reason : null;
}

/** The payload of a `data-model-switch` part; else null. */
export function modelSwitchOf(part: PartLike): ModelSwitchData | null {
  if (part.type !== MODEL_SWITCH_PART) return null;
  return hasStringFields<keyof ModelSwitchData>(part.data, ['from', 'to']) ? part.data : null;
}

/** The muted line shown in a reply that a backup key answered. */
export function modelSwitchText({ from, to }: ModelSwitchData): string {
  return `Switched to ${to} — ${from} didn't respond or is out of quota.`;
}
