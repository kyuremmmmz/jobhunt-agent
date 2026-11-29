import { Agent } from '@mastra/core/agent';
import { tokenLimiter } from '../tokens/token-limiter';
import { jobMatchSchema } from '../../shared/schemas/job-match';
import { matchingInstructions } from './matching-instructions';
import { createInjectionGuard, guardRailNormalizer } from '../guard/normalizer';
import { resolveModels } from '../models/resolveModels';

// Models come from the request's key getter (passed through by matchJob); evals use the dev fallback.
export const jobMatchingAgent = new Agent({
  id: 'job-matching-agent',
  name: 'Job Matching Agent',
  instructions: matchingInstructions,
  model: ({ requestContext }) => resolveModels(requestContext, 'chat'),
  outputProcessors: [tokenLimiter],
  defaultOptions: {
    structuredOutput: { schema: jobMatchSchema },
  },
  inputProcessors: async ({ requestContext }) => [
    guardRailNormalizer,
    createInjectionGuard(await resolveModels(requestContext, 'guard')),
  ],
});
