export type ModelProvider = 'google' | 'anthropic' | 'openai';

export type ModelId = `${string}/${string}`;

export type ProviderConfig = {
  label: string;
  chatModel: ModelId;
  guardModel: ModelId;
  keyHint: string;
};

export type StoredModelKey = {
  id: string;
  provider: ModelProvider;
  apiKey: string;
  last4: string;
  savedAt: number;
};

export type PublicModelKey = Omit<StoredModelKey, 'apiKey'>;

export type KeyListError = 'DUPLICATE_PROVIDER' | 'LIMIT_REACHED' | 'NOT_FOUND';
