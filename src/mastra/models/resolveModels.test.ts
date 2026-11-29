import { describe, expect, it } from 'vitest';
import { RequestContext } from '@mastra/core/request-context';
import type { StoredModelKey } from '../../shared/model/modelKey';
import {
  MODEL_KEYS_CONTEXT_KEY,
  NoModelKeyError,
  resolveModels,
  toModelFallbacks,
  type GetModelKeys,
  type ResolveEnv,
} from './resolveModels';

const googleKey: StoredModelKey = {
  id: 'k1',
  provider: 'google',
  apiKey: 'google-secret',
  last4: 'cret',
  savedAt: 1,
};

const anthropicKey: StoredModelKey = {
  id: 'k2',
  provider: 'anthropic',
  apiKey: 'anthropic-secret',
  last4: 'cret',
  savedAt: 2,
};

const DEV_ENV: ResolveEnv = {
  NODE_ENV: 'development',
  GOOGLE_GENERATIVE_AI_API_KEY: 'env-google-key',
};

const PROD_ENV: ResolveEnv = {
  NODE_ENV: 'production',
  GOOGLE_GENERATIVE_AI_API_KEY: 'env-google-key',
};

function contextWithKeys(keys: StoredModelKey[]): RequestContext {
  const requestContext = new RequestContext();
  const getModelKeys: GetModelKeys = async () => keys;
  requestContext.set(MODEL_KEYS_CONTEXT_KEY, getModelKeys);
  return requestContext;
}

describe('toModelFallbacks', () => {
  it('keeps key order and uses each provider chat model', () => {
    expect(toModelFallbacks([anthropicKey, googleKey], 'chat')).toEqual([
      { model: { id: 'anthropic/claude-sonnet-5-5', apiKey: 'anthropic-secret' }, maxRetries: 1 },
      { model: { id: 'google/gemini-3.8-flash', apiKey: 'google-secret' }, maxRetries: 1 },
    ]);
  });

  it('uses the guard model for the guard role', () => {
    expect(toModelFallbacks([anthropicKey], 'guard')).toEqual([
      { model: { id: 'anthropic/claude-haiku-5-5', apiKey: 'anthropic-secret' }, maxRetries: 1 },
    ]);
  });
});

describe('resolveModels', () => {
  it('throws NoModelKeyError when the getter returns no keys', async () => {
    await expect(resolveModels(contextWithKeys([]), 'chat', DEV_ENV)).rejects.toBeInstanceOf(
      NoModelKeyError,
    );
  });

  it('uses the env Google key in development when no getter is present', async () => {
    await expect(resolveModels(new RequestContext(), 'chat', DEV_ENV)).resolves.toEqual([
      { model: { id: 'google/gemini-3.8-flash', apiKey: 'env-google-key' }, maxRetries: 1 },
    ]);
  });

  it('throws in development when no getter and no env key are present', async () => {
    const env: ResolveEnv = { NODE_ENV: 'development' };
    await expect(resolveModels(new RequestContext(), 'chat', env)).rejects.toBeInstanceOf(
      NoModelKeyError,
    );
  });

  it('throws in production when no getter is present, without reading the env key', async () => {
    await expect(resolveModels(new RequestContext(), 'chat', PROD_ENV)).rejects.toThrow(
      'Model key getter missing from request context',
    );
  });

  it('gives the guard one entry per key, primary first', async () => {
    const models = await resolveModels(contextWithKeys([googleKey, anthropicKey]), 'guard', PROD_ENV);
    expect(models).toEqual([
      { model: { id: 'google/gemini-3.8-flash', apiKey: 'google-secret' }, maxRetries: 1 },
      { model: { id: 'anthropic/claude-haiku-5-5', apiKey: 'anthropic-secret' }, maxRetries: 1 },
    ]);
  });

  it('never puts a key string in a thrown error message', async () => {
    const error = await resolveModels(contextWithKeys([]), 'chat', DEV_ENV).catch((e: Error) => e);
    expect(String(error)).not.toContain('secret');
    expect(String(error)).not.toContain('env-google-key');
  });
});
