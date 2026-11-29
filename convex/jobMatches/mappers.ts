import type { JobMatchCard, JobMatchDoc } from './model';

export function toJobMatchSummary(doc: JobMatchDoc) {
  return {
    id: doc._id,
    title: doc.job.title,
    company: doc.job.company ?? 'Unknown company',
    workArrangement: doc.job.workArrangement,
    salary: doc.job.salary,
    matchScore: doc.matchScore,
    eligibility: doc.eligibility,
  };
}

// The agent writes one reasoning paragraph; its first sentence is the card summary.
function firstSentence(text: string): string {
  const end = text.search(/[.!?](\s|$)/);
  return end === -1 ? text : text.slice(0, end + 1);
}

export function toJobMatchCard(doc: JobMatchDoc): JobMatchCard {
  return {
    ...toJobMatchSummary(doc),
    employmentType: doc.job.employmentType,
    confidence: doc.confidence,
    summary: firstSentence(doc.reasoning),
    reasoning: doc.reasoning,
    criteria: doc.criteria,
    matchedSkills: doc.matchedSkills,
    missingRequiredSkills: doc.missingRequiredSkills,
    missingPreferredSkills: doc.missingPreferredSkills,
    saved: doc.saved,
  };
}
