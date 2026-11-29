import type { JobPostingCard, JobPostingDoc } from './model';

export function toJobPostingCard(doc: JobPostingDoc): JobPostingCard {
  return {
    id: doc._id,
    title: doc.title,
    company: doc.company,
    location: doc.location,
    workMode: doc.workMode,
    skills: doc.skills,
    applyUrl: doc.applyUrl,
    postedAt: doc.postedAt,
  };
}
