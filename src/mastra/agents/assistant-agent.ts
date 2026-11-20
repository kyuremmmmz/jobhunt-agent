import { Agent } from '@mastra/core/agent';
import { Memory } from '@mastra/memory';
import { guardRailNormalizer, promptInjectionGuard } from '../guard/normalizer';
import { tokenLimiter } from '../tokens/token-limiter';
import { matchJobTool } from '../tools/match-job-tool';
import { assistantInstructions } from './assistant-instructions';

// Conversational agent behind /chat: replies in Markdown and delegates scoring to matchJob.
export const assistantAgent = new Agent({
  id: 'assistant-agent',
  name: 'Job Hunt Assistant',
  instructions: assistantInstructions,
  model: 'google/gemini-3.8-flash',
  tools: { matchJob: matchJobTool },
  memory: new Memory({ options: { lastMessages: 20 } }),
  inputProcessors: [guardRailNormalizer, promptInjectionGuard],
  outputProcessors: [tokenLimiter],
});
