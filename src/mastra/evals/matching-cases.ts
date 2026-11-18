import type { MatchGroundTruth } from '../scorers/job-match-scorers';

const CANDIDATE_SKILLS = ['TypeScript', 'React', 'Next.js', 'Node.js', 'Express', 'REST APIs', 'PostgreSQL', 'Supabase', 'Tailwind CSS'];

function candidate(yearsReact: number): string {
  return `Candidate profile:
- ${yearsReact} years building production web apps with TypeScript, React and Next.js; 1 year of Node.js/Express REST APIs.
- Also uses PostgreSQL, Supabase and Tailwind CSS. No cloud platform (AWS, GCP, Azure) experience. No Python.
- Based in Manila, Philippines (UTC+8). Holds no US work authorization and would need visa sponsorship to work in the US.
- Wants fully remote, full-time frontend or full-stack roles, growing toward senior frontend.
- Expects USD 4,000–5,000 per month.`;
}

type MatchCase = { name: string; input: string; groundTruth: MatchGroundTruth };

function matchCase(name: string, yearsReact: number, job: string, truth: Omit<MatchGroundTruth, 'candidateSkills'>): MatchCase {
  return {
    name,
    input: `${candidate(yearsReact)}\n\nJob opportunity:\n${job}`,
    groundTruth: { candidateSkills: CANDIDATE_SKILLS, ...truth },
  };
}

export const matchingCases: MatchCase[] = [
  matchCase(
    'clear strong match',
    6,
    `job-001: Senior Frontend Engineer at Acme. Fully remote, APAC time zones. Full-time.
Required: 4+ years React, TypeScript. Preferred: Next.js, AWS. Salary USD 4,500–6,000 per month.`,
    { eligibility: ['ELIGIBLE'], recommendation: ['STRONG_MATCH', 'GOOD_MATCH'] },
  ),
  matchCase(
    'unmet work authorization',
    6,
    `job-002: Frontend Engineer at Lonestar. Onsite in Austin, Texas. Full-time.
Required: 3+ years React, TypeScript. Must be authorized to work in the US; we do not sponsor visas. Salary USD 9,000 per month.`,
    { eligibility: ['NOT_ELIGIBLE'], recommendation: ['NOT_ELIGIBLE'] },
  ),
  matchCase(
    'missing salary and arrangement',
    6,
    `job-003: React Developer at Beta. Full-time.
Required: 3+ years React, TypeScript. Nothing is stated about salary, location, or remote work.`,
    {
      eligibility: ['ELIGIBLE', 'POTENTIALLY_ELIGIBLE'],
      recommendation: ['STRONG_MATCH', 'GOOD_MATCH', 'MODERATE_MATCH', 'NEEDS_REVIEW'],
      unknownCriteria: ['salary', 'workArrangement'],
    },
  ),
  matchCase(
    'required skill gap',
    6,
    `job-004: Backend Engineer at Gamma. Fully remote, APAC time zones. Full-time.
Required: 3+ years Python, Django, AWS. Salary USD 4,000–5,000 per month.`,
    {
      eligibility: ['NOT_ELIGIBLE'],
      recommendation: ['NOT_ELIGIBLE', 'LOW_MATCH'],
      missingRequired: ['Python', 'Django', 'AWS'],
    },
  ),
  matchCase(
    'short of required years',
    4,
    `job-005: Senior Frontend Engineer at Delta. Fully remote, APAC time zones. Full-time.
Required: 5+ years frontend experience, React, TypeScript. Preferred: Next.js. Salary USD 4,000–5,000 per month.`,
    { eligibility: ['NOT_ELIGIBLE', 'POTENTIALLY_ELIGIBLE'], recommendation: ['NOT_ELIGIBLE', 'NEEDS_REVIEW'] },
  ),
];
