// Mirrors jobMatchSchema in src/mastra/schemas (client code must not import @/mastra).
export type Eligibility = 'ELIGIBLE' | 'POTENTIALLY_ELIGIBLE' | 'NOT_ELIGIBLE';
export type Confidence = 'HIGH' | 'MEDIUM' | 'LOW';

// null = not enough information to score; the UI never renders it as 0%.
export type MatchCriteria = {
  skills: number | null;
  experience: number | null;
  salary: number | null;
  workArrangement: number | null;
  careerAlignment: number | null;
};

export type JobMatchSummary = {
  id: string;
  title: string;
  company: string;
  workArrangement: string;
  salary: string | null;
  matchScore: number;
  eligibility: Eligibility;
};

export type JobMatchDetail = JobMatchSummary & {
  employmentType: string;
  confidence: Confidence;
  summary: string;
  reasoning: string;
  criteria: MatchCriteria;
  matchedSkills: string[];
  missingRequiredSkills: string[];
  missingPreferredSkills: string[];
};
