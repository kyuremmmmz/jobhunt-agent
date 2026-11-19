// Mirrors jobMatchSchema in src/mastra/schemas (client code must not import @/mastra).
export type Eligibility = 'ELIGIBLE' | 'POTENTIALLY_ELIGIBLE' | 'NOT_ELIGIBLE';

export type JobMatchSummary = {
  id: string;
  title: string;
  company: string;
  workArrangement: string;
  salary: string | null;
  matchScore: number;
  eligibility: Eligibility;
};
