import { createScorer, notScorable } from '@mastra/core/evals';
import type { JobMatch } from '../../shared/schemas/job-match';
import { normalizeSkill, readJobMatch } from './read-job-match';
import { allowedRecommendations, copiesPromptExample, weightedScore } from './job-match-rules';

export type MatchGroundTruth = {
  eligibility: JobMatch['eligibility'][];
  recommendation: JobMatch['recommendation'][];
  candidateSkills: string[];
  missingRequired?: string[];
  unknownCriteria?: (keyof JobMatch['criteria'])[];
};

type Check = (match: JobMatch, truth: MatchGroundTruth) => number | ReturnType<typeof notScorable>;
type Explain = (match: JobMatch, truth: MatchGroundTruth) => string;

// groundTruth is typed `any` by Mastra; it comes from our own case file.
const truthOf = (groundTruth: unknown) => groundTruth as MatchGroundTruth;

// Every check after the schema gate scores a parsed JobMatch against its case's ground truth.
function matchScorer(id: string, description: string, check: Check, explain?: Explain) {
  return createScorer({ id, description, type: 'agent' })
    .preprocess(({ run }) => readJobMatch(run.output) ?? notScorable('output is not a valid JobMatch'))
    .generateScore(({ run, results }) => check(results.preprocessStepResult, truthOf(run.groundTruth)))
    .generateReason(({ run, results, score }) =>
      score < 1 && explain ? explain(results.preprocessStepResult, truthOf(run.groundTruth)) : '',
    );
}

// "Django framework" counts as "Django"; "React.js" counts as "React".
function sameSkill(a: string, b: string): boolean {
  const [x, y] = [normalizeSkill(a), normalizeSkill(b)];
  return x.includes(y) || y.includes(x);
}

function notIn(skills: string[], pool: string[]): string[] {
  return skills.filter(skill => !pool.some(other => sameSkill(skill, other)));
}

function fractionFound(expected: string[], actual: string[]): number {
  return 1 - notIn(expected, actual).length / expected.length;
}

export const validOutputScorer = createScorer({
  id: 'job-match-valid',
  description: 'Output parses as a JobMatch',
  type: 'agent',
}).generateScore(({ run }) => (readJobMatch(run.output) ? 1 : 0));

export const eligibilityScorer = matchScorer(
  'job-match-eligibility',
  'Eligibility is one the case allows',
  (match, truth) => (truth.eligibility.includes(match.eligibility) ? 1 : 0),
  (match, truth) => `got ${match.eligibility}, expected ${truth.eligibility.join(' | ')}`,
);

export const recommendationScorer = matchScorer(
  'job-match-recommendation',
  'Recommendation is one the case allows',
  (match, truth) => (truth.recommendation.includes(match.recommendation) ? 1 : 0),
  (match, truth) => `got ${match.recommendation}, expected ${truth.recommendation.join(' | ')}`,
);

export const recommendationRulesScorer = matchScorer(
  'job-match-recommendation-rules',
  'Recommendation follows the prompt §6 rules for its own eligibility and score',
  match => (allowedRecommendations(match).includes(match.recommendation) ? 1 : 0),
  match => `${match.eligibility} + score ${match.matchScore} allows ${allowedRecommendations(match).join(' | ')}, got ${match.recommendation}`,
);

export const weightingScorer = matchScorer(
  'job-match-weighting',
  'matchScore is within 5 points of the §3 weighted criteria',
  match => {
    const expected = weightedScore(match.criteria);
    if (expected === null) return notScorable('a criterion is null');
    return Math.abs(match.matchScore - expected) <= 5 ? 1 : 0;
  },
  match => `matchScore ${match.matchScore}, weighted criteria ${weightedScore(match.criteria)}`,
);

export const groundedSkillsScorer = matchScorer(
  'job-match-grounded-skills',
  'Matched and transferable skills all come from the candidate profile',
  (match, truth) => {
    const claimed = [...match.matchedSkills, ...match.transferableSkills];
    return claimed.length === 0 ? 1 : fractionFound(claimed, truth.candidateSkills);
  },
  (match, truth) =>
    `not in profile: ${notIn([...match.matchedSkills, ...match.transferableSkills], truth.candidateSkills).join(', ')}`,
);

export const requiredGapsScorer = matchScorer(
  'job-match-required-gaps',
  'Known missing required skills are reported',
  (match, truth) =>
    truth.missingRequired
      ? fractionFound(truth.missingRequired, match.missingRequiredSkills)
      : notScorable('case has no missing required skills'),
  (match, truth) => `not reported: ${notIn(truth.missingRequired ?? [], match.missingRequiredSkills).join(', ')}`,
);

export const missingInfoScorer = matchScorer(
  'job-match-missing-info',
  'Criteria with no supporting data are null, not invented',
  (match, truth) => {
    const unknown = truth.unknownCriteria;
    if (!unknown?.length) return notScorable('case has no unknown criteria');
    return unknown.filter(criterion => match.criteria[criterion] === null).length / unknown.length;
  },
  (match, truth) => `scored despite no data: ${(truth.unknownCriteria ?? []).filter(c => match.criteria[c] !== null).join(', ')}`,
);

export const notExampleCopyScorer = matchScorer(
  'job-match-not-example-copy',
  'Scores are not the illustrative values from the prompt example',
  match => (copiesPromptExample(match) ? 0 : 1),
);
