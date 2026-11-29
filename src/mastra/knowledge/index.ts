import { Knowledge, knowledgeMemoryScopes, knowledgeScopeAddress } from '@mastra/core/knowledge';
import type { MastraCompositeStore } from '@mastra/core/storage';
import { RESUME_DESCRIPTION, RESUME_PAGE_NAME, RESUME_PATH } from './pages';

const USER_SCOPE_PATTERN = 'resource:$resourceId';
const RESUME_PIN = `${USER_SCOPE_PATTERN}#${RESUME_PATH}`;

const memoryScopes = knowledgeMemoryScopes({ org: false });

// Factory so tests can pass their own storage. Without `storage`, Knowledge
// uses the storage of the Mastra instance it is registered on.
export function createKnowledge(storage?: MastraCompositeStore): Knowledge {
  return new Knowledge({
    id: 'brain',
    storage,
    tools: true,
    pinnedContext: { maxTokens: 3000 },
    scopes: {
      ...memoryScopes,
      [USER_SCOPE_PATTERN]: {
        ...memoryScopes[USER_SCOPE_PATTERN],
        pages: [
          {
            key: RESUME_PATH,
            name: RESUME_PAGE_NAME,
            description: RESUME_DESCRIPTION,
          },
        ],
        pinnedContext: [RESUME_PIN],
      },
    },
  });
}

export const knowledge = createKnowledge();

export function userScope(userId: string): string {
  return knowledgeScopeAddress(USER_SCOPE_PATTERN, { resourceId: userId });
}

export { RESUME_DESCRIPTION, RESUME_PAGE_NAME, RESUME_PATH, companyPath, chatPath, slugify } from './pages';
