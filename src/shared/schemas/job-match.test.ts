import { describe, expect, it } from 'vitest';
import { jobMatchSchema } from './job-match';

const validMatch = {
  jobId: 'job-001',
  matchScore: 87,
  eligibility: 'ELIGIBLE',
  recommendation: 'STRONG_MATCH',
  criteria: {
    skills: 90,
    experience: 85,
    salary: null,
    workArrangement: 100,
    careerAlignment: 75,
  },
  job: {
    title: 'Frontend Engineer',
    company: 'Acme',
    workArrangement: 'Remote',
    employmentType: 'Full-time',
    salary: null,
  },
  matchedSkills: ['TypeScript'],
  transferableSkills: [],
  missingRequiredSkills: [],
  missingPreferredSkills: ['AWS'],
  eligibilityIssues: [],
  strengths: ['Relevant React experience'],
  risks: [],
  applicationReadiness: {
    ready: true,
    experienceToEmphasize: [],
    projectsToHighlight: [],
    clarificationsNeeded: [],
    suggestedImprovements: [],
    questionsBeforeApplying: [],
  },
  reasoning: 'Strong alignment.',
  confidence: 'HIGH',
};

describe('jobMatchSchema', () => {
  it('accepts a match with a job block', () => {
    expect(jobMatchSchema.safeParse(validMatch).success).toBe(true);
  });

  it('accepts a null company', () => {
    const match = { ...validMatch, job: { ...validMatch.job, company: null } };
    expect(jobMatchSchema.safeParse(match).success).toBe(true);
  });

  it('rejects a match without a job block', () => {
    const withoutJob: Partial<typeof validMatch> = { ...validMatch };
    delete withoutJob.job;
    expect(jobMatchSchema.safeParse(withoutJob).success).toBe(false);
  });
});
