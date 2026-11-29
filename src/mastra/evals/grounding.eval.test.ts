import { describe, expect, it } from 'vitest';
import { Agent } from '@mastra/core/agent';
import { runEvals } from '@mastra/core/evals';
import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { buildAssistantInstructions } from '../agents/assistant-instructions';
import { resolveModels } from '../models/resolveModels';
import { admitsMissingScorer, answerPresentScorer, noInventedNumbersScorer } from '../scorers/grounding-scorer';
import { groundingCases, stubApplications, stubMatches, stubPreferences } from './grounding-cases';

process.loadEnvFile('.env');

// The real assistant instructions with read tools that return fixed data, so the answer is known.
// Knowledge tools are left out: this eval checks answers against tool data, not note recall.
const noInput = z.object({});

function stubTool(id: string, description: string, output: unknown) {
  return createTool({ id, description, inputSchema: noInput, execute: async () => output });
}

const groundingAgent = new Agent({
  id: 'grounding-eval-agent',
  name: 'Grounding eval assistant',
  instructions: buildAssistantInstructions('eval-thread'),
  model: ({ requestContext }) => resolveModels(requestContext, 'chat'),
  tools: {
    listApplications: stubTool('list-applications', "Read-only. The user's job applications.", { applications: stubApplications }),
    listJobMatches: stubTool('list-job-matches', "Read-only. The user's saved job matches.", { matches: stubMatches }),
    getPreferences: stubTool('get-preferences', "Read-only. The user's job preferences.", stubPreferences),
  },
});

const caseNames = new Map(groundingCases.map((c) => [c.input, c.name]));

describe('assistant grounding', () => {
  it('answers from tool data and admits when the data has no answer', async () => {
    const failures: string[] = [];

    const result = await runEvals({
      target: groundingAgent,
      data: groundingCases.map(({ input, groundTruth }) => ({ input, groundTruth })),
      concurrency: 2,
      scorers: [
        { scorer: answerPresentScorer, threshold: 1 },
        { scorer: admitsMissingScorer, threshold: 1 },
        { scorer: noInventedNumbersScorer, threshold: 1 },
      ],
      onItemComplete: ({ item, scorerResults, targetResult }) => {
        const failed = Object.entries(scorerResults)
          .filter(([, r]) => typeof r?.score === 'number' && r.score < 1)
          .map(([id, r]) => `${id}=${r.score}${r.reason ? ` (${r.reason})` : ''}`);
        if (failed.length) failures.push(`${caseNames.get(String(item.input))}: ${failed.join("; ")}\n    reply: ${targetResult.text}`);
      },
    });

    expect(result.verdict, ['Failing cases:', ...failures].join('\n  ')).toBe('passed');
  }, 300_000);
});
