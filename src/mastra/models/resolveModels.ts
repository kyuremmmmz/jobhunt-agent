import type { ModelWithRetries } from '@mastra/core/agent';
import type { RequestContext } from '@mastra/core/request-context';
import { MODEL_PROVIDERS } from '../../shared/config/modelProviders';
import type { ModelId, ModelProvider, StoredModelKey } from '../../shared/model/modelKey';

/** RequestContext key for the per-request key getter. The context holds the getter, never the keys. */
export const MODEL_KEYS_CONTEXT_KEY = 'getModelKeys';

export type GetModelKeys = () => Promise<StoredModelKey[]>;

export type ModelRole = 'chat' | 'guard';

export type ResolveEnv = {
  NODE_ENV?: string;
  GOOGLE_GENERATIVE_AI_API_KEY?: string;
};

const RETRIES_PER_KEY = 1;
const DEV_FALLBACK_PROVIDER: ModelProvider = 'google';

/** The signed-in user has no saved key (or, in dev, no env key either). */
export class NoModelKeyError extends Error {
  constructor() {
    super('No model key saved');
    this.name = 'NoModelKeyError';
  }
}

/** A production request reached an agent without the key getter: a wiring bug, not a user state. */
export class MissingModelKeyGetterError extends Error {
  constructor() {
    super('Model key getter missing from request context');
    this.name = 'MissingModelKeyGetterError';
  }
}

function modelIdFor(provider: ModelProvider, role: ModelRole): ModelId {
  const config = MODEL_PROVIDERS[provider];
  return role === 'chat' ? config.chatModel : config.guardModel;
}

function toModelFallback(provider: ModelProvider, apiKey: string, role: ModelRole): ModelWithRetries {
  return {
    model: { id: modelIdFor(provider, role), apiKey },
    maxRetries: RETRIES_PER_KEY,
  };
}

/** One fallback entry per saved key, in the user's order (first = primary). */
export function toModelFallbacks(keys: StoredModelKey[], role: ModelRole): ModelWithRetries[] {
  return keys.map((key) => toModelFallback(key.provider, key.apiKey, role));
}

function readKeyGetter(requestContext: RequestContext): GetModelKeys | undefined {
  const getter = requestContext.get(MODEL_KEYS_CONTEXT_KEY);
  return typeof getter === 'function' ? (getter as GetModelKeys) : undefined;
}

/** Local runs without a request getter (evals, Studio) use the env Google key. Never in production. */
function devFallback(role: ModelRole, env: ResolveEnv): ModelWithRetries[] {
  if (env.NODE_ENV === 'production') throw new MissingModelKeyGetterError();
  const apiKey = env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) throw new NoModelKeyError();
  return [toModelFallback(DEV_FALLBACK_PROVIDER, apiKey, role)];
}

/** Resolves the model fallback list for one agent call from the request's key getter. */
export async function resolveModels(
  requestContext: RequestContext,
  role: ModelRole,
  env: ResolveEnv = process.env,
): Promise<ModelWithRetries[]> {
  const getModelKeys = readKeyGetter(requestContext);
  if (!getModelKeys) return devFallback(role, env);
  const keys = await getModelKeys();
  if (keys.length === 0) throw new NoModelKeyError();
  return toModelFallbacks(keys, role);
}
