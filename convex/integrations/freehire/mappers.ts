import type { JobPostingInput } from '../../jobPostings/model';
import type { FreehireJob } from './model';

export function toJobPostingInput(job: FreehireJob): JobPostingInput {
  return {
    source: 'freehire',
    externalId: job.public_slug,
    title: job.title,
    company: job.company,
    location: job.location ?? null,
    countries: job.countries ?? [],
    workMode: job.work_mode ?? null,
    employmentType: job.enrichment?.employment_type ?? null,
    skills: job.skills ?? [],
    applyUrl: job.apply_url,
    postedAt: Date.parse(job.posted_at),
  };
}
