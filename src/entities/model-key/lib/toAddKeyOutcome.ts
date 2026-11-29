import type { AddKeyOutcome } from '../model/types';

const CREATED = 201;

const OUTCOME_BY_CODE: Record<string, AddKeyOutcome> = {
  KEY_REJECTED: 'rejected',
  DUPLICATE_PROVIDER: 'duplicate',
  LIMIT_REACHED: 'limit',
};

/** POST /api/model-keys status + `{ code }` → what the form says. Anything unexpected is 'failed'. */
export function toAddKeyOutcome(status: number, code: string | undefined): AddKeyOutcome {
  if (status === CREATED) return 'saved';
  if (code === undefined || !Object.hasOwn(OUTCOME_BY_CODE, code)) return 'failed';
  return OUTCOME_BY_CODE[code];
}
