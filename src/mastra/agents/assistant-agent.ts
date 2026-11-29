import { Agent } from '@mastra/core/agent';
import { MASTRA_THREAD_ID_KEY } from '@mastra/core/request-context';
import { Memory } from '@mastra/memory';
import { createInjectionGuard, guardRailNormalizer } from '../guard/normalizer';
import { resolveModels } from '../models/resolveModels';
import { knowledge } from '../knowledge';
import { tokenLimiter } from '../tokens/token-limiter';
import { getPreferencesTool, listApplicationsTool, listJobMatchesTool } from '../tools/convex-read-tools';
import { matchJobTool } from '../tools/match-job-tool';
import { buildAssistantInstructions } from './assistant-instructions';

// Conversational agent behind /chat: replies in Markdown and delegates scoring to matchJob.
// Models come from the signed-in user's saved keys, in their order (first = primary).
export const assistantAgent = new Agent({
  id: 'assistant-agent',
  name: 'Job Hunt Assistant',
  // The chat route sets the thread id on the request context, so the takeaway page path is concrete.
  instructions: ({ requestContext }) => {
    const threadId = requestContext.get(MASTRA_THREAD_ID_KEY);
    return buildAssistantInstructions(typeof threadId === 'string' ? threadId : undefined);
  },
  model: ({ requestContext }) => resolveModels(requestContext, 'chat'),
  tools: {
    matchJob: matchJobTool,
    listApplications: listApplicationsTool,
    listJobMatches: listJobMatchesTool,
    getPreferences: getPreferencesTool,
  },
  knowledge,
  memory: new Memory({ options: { lastMessages: 20 } }),
  inputProcessors: async ({ requestContext }) => [
    guardRailNormalizer,
    createInjectionGuard(await resolveModels(requestContext, 'guard')),
  ],
  outputProcessors: [tokenLimiter],
});
