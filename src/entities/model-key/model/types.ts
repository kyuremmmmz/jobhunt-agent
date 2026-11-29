import type { ModelProvider, PublicModelKey } from '@/shared/model/modelKey';

export type { ModelProvider, PublicModelKey };

/** What the Add key form sends. The key only travels in this request body. */
export type NewModelKey = {
  provider: ModelProvider;
  apiKey: string;
};

export type MoveDirection = 'up' | 'down';

export type AddKeyOutcome = 'saved' | 'rejected' | 'duplicate' | 'limit' | 'failed';
