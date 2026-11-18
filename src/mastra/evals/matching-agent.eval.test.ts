import { describe, expect, it } from 'vitest';
import { runEvals } from '@mastra/core/evals';
import { mastra } from '../index';
import { matchingCases } from './matching-cases';
import {
  eligibilityScorer,
  groundedSkillsScorer,
  missingInfoScorer,
  notExampleCopyScorer,
  recommendationRulesScorer,
  recommendationScorer,
  requiredGapsScorer,
  validOutputScorer,
  weightingScorer,
} from '../scorers/job-match-scorers';

process.loadEnvFile('.env');

const caseNames = new Map(matchingCases.map(c => [c.input, c.name]));

type ScorerOutcome = { score?: number; reason?: string };

function failedChecks(scorerResults: Record<string, ScorerOutcome>): string[] {
  return Object.entries(scorerResults)
    .filter(([, result]) => typeof result?.score === 'number' && result.score < 1)
    .map(([id, result]) => `${id}=${result.score?.toFixed(2)}${result.reason ? ` (${result.reason})` : ''}`);
}

describe('job matching agent', () => {
  it('meets the matching prompt rules on the case set', async () => {
    const failures: string[] = [];

    const result = await runEvals({
      target: mastra.getAgent('jobMatchingAgent'),
      data: matchingCases.map(({ input, groundTruth }) => ({ input, groundTruth })),
      concurrency: 3,
      gates: [validOutputScorer, recommendationRulesScorer],
      scorers: [
        { scorer: eligibilityScorer, threshold: 1 },
        { scorer: recommendationScorer, threshold: 1 },
        { scorer: groundedSkillsScorer, threshold: 1 },
        { scorer: requiredGapsScorer, threshold: 1 },
        { scorer: missingInfoScorer, threshold: 1 },
        { scorer: notExampleCopyScorer, threshold: 1 },
        { scorer: weightingScorer, threshold: 0.8 },
      ],
      onItemComplete: ({ item, scorerResults }) => {
        const failed = failedChecks(scorerResults);
        if (failed.length) failures.push(`${caseNames.get(String(item.input))}:\n    ${failed.join('\n    ')}`);
      },
    });

    expect(result.verdict, ['Failing cases:', ...failures].join('\n  ')).toBe('passed');
  }, 300_000);
});
