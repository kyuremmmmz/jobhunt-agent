import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { createInjectionGuard, guardRailNormalizer } from '../guard/normalizer';
import { resolveModels } from '../models/resolveModels';
import { knowledge } from '../knowledge';
import { tokenLimiter } from '../tokens/token-limiter';
import { getPreferencesTool, listApplicationsTool, listJobMatchesTool } from '../tools/convex-read-tools';
import { matchJobTool } from '../tools/match-job-tool';
import { assistantInstructions } from './assistant-instructions';

// Conversational agent behind /chat: replies in Markdown and delegates scoring to matchJob.
// Models come from the signed-in user's saved keys, in their order (first = primary).
export const assistantAgent = new Agent({
  id: 'assistant-agent',
  name: 'Job Hunt Assistant',
  instructions: assistantInstructions,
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
