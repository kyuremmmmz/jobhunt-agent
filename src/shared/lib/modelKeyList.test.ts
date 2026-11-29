import { describe, expect, it } from 'vitest';
import type { ModelProvider, StoredModelKey } from '../model/modelKey';
import {
  addKey,
  maskLast4,
  moveKey,
  removeKey,
  toPublicKeys,
} from './modelKeyList';

function makeKey(id: string, provider: ModelProvider): StoredModelKey {
  return {
    id,
    provider,
    apiKey: `secret-${id}-9999`,
    last4: '9999',
    savedAt: 1,
  };
}

const google = makeKey('g', 'google');
const anthropic = makeKey('a', 'anthropic');
const openai = makeKey('o', 'openai');

function idsOf(keys: StoredModelKey[]): string[] {
  return keys.map((key) => key.id);
}

describe('maskLast4', () => {
  it('returns the last four characters', () => {
    expect(maskLast4('sk-abcdef1234')).toBe('1234');
  });

  it('returns short keys whole', () => {
    expect(maskLast4('abc')).toBe('abc');
  });
});

describe('toPublicKeys', () => {
  it('never exposes the api key', () => {
    const out = toPublicKeys([google, anthropic]);
    expect(JSON.stringify(out)).not.toContain(google.apiKey);
    expect(JSON.stringify(out)).not.toContain('apiKey');
  });
});

describe('addKey', () => {
  it('appends a key', () => {
    const out = addKey([google], anthropic);
    expect(out).toEqual([google, anthropic]);
  });

  it('rejects a second key for the same provider', () => {
    expect(addKey([google], makeKey('g2', 'google'))).toBe('DUPLICATE_PROVIDER');
  });

  it('rejects a fourth key', () => {
    const full = [google, anthropic, openai];
    expect(addKey(full, makeKey('x', 'google'))).toBe('LIMIT_REACHED');
  });
});

describe('removeKey', () => {
  it('removes by id', () => {
    expect(removeKey([google, anthropic], 'g')).toEqual([anthropic]);
  });

  it('returns NOT_FOUND for an unknown id', () => {
    expect(removeKey([google], 'zzz')).toBe('NOT_FOUND');
  });
});

describe('moveKey', () => {
  const list = [google, anthropic, openai];

  it('moves a key up', () => {
    const out = moveKey(list, 'a', 'up');
    expect(idsOf(out as StoredModelKey[])).toEqual(['a', 'g', 'o']);
  });

  it('moves a key down', () => {
    const out = moveKey(list, 'g', 'down');
    expect(idsOf(out as StoredModelKey[])).toEqual(['a', 'g', 'o']);
  });

  it('leaves the list unchanged when moving the first up', () => {
    expect(moveKey(list, 'g', 'up')).toEqual(list);
  });

  it('returns NOT_FOUND for an unknown id', () => {
    expect(moveKey(list, 'zzz', 'up')).toBe('NOT_FOUND');
  });
});
