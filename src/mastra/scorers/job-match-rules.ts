import type { JobMatch } from '../../shared/schemas/job-match';

type Recommendation = JobMatch['recommendation'];
type Criterion = keyof JobMatch['criteria'];

// Weights from the matching prompt, §3.
export const CRITERION_WEIGHTS: Record<Criterion, number> = {
  skills: 0.35,
  experience: 0.25,
  salary: 0.15,
  workArrangement: 0.15,
  careerAlignment: 0.1,
};

export function weightedScore(criteria: JobMatch['criteria']): number | null {
  let total = 0;
  for (const [criterion, weight] of Object.entries(CRITERION_WEIGHTS)) {
    const value = criteria[criterion as Criterion];
    if (value === null) return null;
    total += value * weight;
  }
  return Math.round(total);
}

function scoreBand(score: number): Recommendation {
  if (score >= 85) return 'STRONG_MATCH';
  if (score >= 70) return 'GOOD_MATCH';
  if (score >= 50) return 'MODERATE_MATCH';
  return 'LOW_MATCH';
}

// Recommendations the prompt's §6 allows for a given eligibility + score.
export function allowedRecommendations(match: JobMatch): Recommendation[] {
  if (match.eligibility === 'NOT_ELIGIBLE') return ['NOT_ELIGIBLE'];
  if (match.eligibility === 'POTENTIALLY_ELIGIBLE') {
    return match.matchScore < 50 ? ['NEEDS_REVIEW', 'LOW_MATCH'] : ['NEEDS_REVIEW'];
  }
  return [scoreBand(match.matchScore), 'NEEDS_REVIEW'];
}

// The illustrative values in the prompt's "Required Output" example.
export function copiesPromptExample(match: JobMatch): boolean {
  const { skills, experience, salary, workArrangement, careerAlignment } = match.criteria;
  return (
    match.matchScore === 87 &&
    skills === 90 &&
    experience === 85 &&
    salary === 80 &&
    workArrangement === 100 &&
    careerAlignment === 75
  );
}
