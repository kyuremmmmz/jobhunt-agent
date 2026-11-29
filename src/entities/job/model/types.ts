// Mirrors jobMatchSchema in src/shared/schemas/job-match.ts.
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

// Output of the assistant's matchJob tool (jobMatchSchema); only the fields the UI shows.
export type JobMatchResult = {
  jobId: string;
  matchScore: number;
  eligibility: Eligibility;
  confidence: Confidence;
  criteria: MatchCriteria;
  matchedSkills: string[];
  missingRequiredSkills: string[];
  missingPreferredSkills: string[];
  applicationReadiness: { clarificationsNeeded: string[] };
};

// Mirrors jobPostingCard in convex/jobPostings/model.ts.
export type JobPostingWorkMode = 'remote' | 'hybrid' | 'onsite' | null;

export type JobPosting = {
  id: string;
  title: string;
  company: string;
  location: string | null;
  workMode: JobPostingWorkMode;
  skills: string[];
  applyUrl: string;
  postedAt: number;
};

// usePaginatedQuery's status values.
export type JobPostingsStatus = 'LoadingFirstPage' | 'CanLoadMore' | 'LoadingMore' | 'Exhausted';

export type JobPostingsState = {
  postings: JobPosting[];
  status: JobPostingsStatus;
  loadMore: () => void;
};

// A saved match as the Jobs page reads it (mirrors jobMatchCard in convex/jobMatches/model.ts).
export type JobMatch = JobMatchDetail & {
  saved: boolean;
};
