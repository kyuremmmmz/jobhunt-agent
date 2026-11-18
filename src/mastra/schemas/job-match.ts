import { z } from 'zod';

// null = the candidate or job data did not say enough to score this criterion.
const criterionScore = z.number().int().min(0).max(100).nullable();

export const jobMatchSchema = z.object({
  jobId: z.string(),
  matchScore: z.number().int().min(0).max(100),
  eligibility: z.enum(['ELIGIBLE', 'POTENTIALLY_ELIGIBLE', 'NOT_ELIGIBLE']),
  recommendation: z.enum([
    'STRONG_MATCH',
    'GOOD_MATCH',
    'MODERATE_MATCH',
    'LOW_MATCH',
    'NEEDS_REVIEW',
    'NOT_ELIGIBLE',
  ]),
  criteria: z.object({
    skills: criterionScore,
    experience: criterionScore,
    salary: criterionScore,
    workArrangement: criterionScore,
    careerAlignment: criterionScore,
  }),
  matchedSkills: z.array(z.string()),
  transferableSkills: z.array(z.string()),
  missingRequiredSkills: z.array(z.string()),
  missingPreferredSkills: z.array(z.string()),
  eligibilityIssues: z.array(z.string()),
  strengths: z.array(z.string()),
  risks: z.array(z.string()),
  applicationReadiness: z.object({
    ready: z.boolean(),
    experienceToEmphasize: z.array(z.string()),
    projectsToHighlight: z.array(z.string()),
    clarificationsNeeded: z.array(z.string()),
    suggestedImprovements: z.array(z.string()),
    questionsBeforeApplying: z.array(z.string()),
  }),
  reasoning: z.string(),
  confidence: z.enum(['HIGH', 'MEDIUM', 'LOW']),
});

export type JobMatch = z.infer<typeof jobMatchSchema>;
