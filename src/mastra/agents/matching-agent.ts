import { Agent } from '@mastra/core/agent';
import { tokenLimiter } from '../tokens/token-limiter';
import { jobMatchSchema } from '../../shared/schemas/job-match';
import { matchingInstructions } from './matching-instructions';
import { guardRailNormalizer, promptInjectionGuard } from '../guard/normalizer';

export const jobMatchingAgent = new Agent({
  id: 'job-matching-agent',
  name: 'Job Matching Agent',
  instructions: matchingInstructions,
  model: 'google/gemini-3.8-flash',
  outputProcessors: [tokenLimiter],
  defaultOptions: {
    structuredOutput: { schema: jobMatchSchema },
  },
  inputProcessors: [
    guardRailNormalizer,
    promptInjectionGuard,
  ]
});
