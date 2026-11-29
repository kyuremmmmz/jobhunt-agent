import { MAX_MODEL_KEYS } from '../config/modelProviders';
import type {
  KeyListError,
  PublicModelKey,
  StoredModelKey,
} from '../model/modelKey';

const LAST_CHARS = 4;

export function maskLast4(apiKey: string): string {
  return apiKey.slice(-LAST_CHARS);
}

export function toPublicKeys(keys: StoredModelKey[]): PublicModelKey[] {
  return keys.map((key) => ({
    id: key.id,
    provider: key.provider,
    last4: key.last4,
    savedAt: key.savedAt,
  }));
}

export function addKey(
  keys: StoredModelKey[],
  key: StoredModelKey,
): StoredModelKey[] | KeyListError {
  if (keys.length >= MAX_MODEL_KEYS) return 'LIMIT_REACHED';
  if (keys.some((existing) => existing.provider === key.provider)) {
    return 'DUPLICATE_PROVIDER';
  }
  return [...keys, key];
}

export function removeKey(
  keys: StoredModelKey[],
  id: string,
): StoredModelKey[] | KeyListError {
  if (!keys.some((key) => key.id === id)) return 'NOT_FOUND';
  return keys.filter((key) => key.id !== id);
}

export function moveKey(
  keys: StoredModelKey[],
  id: string,
  direction: 'up' | 'down',
): StoredModelKey[] | KeyListError {
  const index = keys.findIndex((key) => key.id === id);
  if (index === -1) return 'NOT_FOUND';

  const target = direction === 'up' ? index - 1 : index + 1;
  if (target < 0 || target >= keys.length) return keys;

  const moved = [...keys];
  [moved[index], moved[target]] = [moved[target], moved[index]];
  return moved;
}
