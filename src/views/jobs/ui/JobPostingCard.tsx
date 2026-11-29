import { Building2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatPostedAgo, type JobPosting } from '@/entities/job';

const MAX_SKILLS = 6;

type JobPostingCardProps = {
  posting: JobPosting;
  now: number;
};

function formatPostingMeta(posting: JobPosting, now: number): string {
  const location = posting.location ?? 'Location not listed';
  return [posting.company, location, formatPostedAgo(posting.postedAt, now)].join(' · ');
}

export function JobPostingCard({ posting, now }: JobPostingCardProps) {
  const skills = posting.skills.slice(0, MAX_SKILLS);

  return (
    <li className="rounded-card border bg-card shadow-card">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
        <span className="hidden size-10 shrink-0 place-items-center rounded-lg border bg-surface-subtle text-ink-secondary sm:grid">
          <Building2 className="size-[18px]" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px]/[22px] font-semibold">{posting.title}</h3>
          <p className="text-xs/[18px] text-ink-secondary">{formatPostingMeta(posting, now)}</p>
          {skills.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Skills">
              {skills.map((skill) => (
                <li key={skill} className="rounded-md border bg-surface-subtle px-2 py-0.5 text-xs/[18px] font-medium">
                  {skill}
                </li>
              ))}
            </ul>
          )}
        </div>
        <Button
          render={
            <a
              href={posting.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Apply to ${posting.title} at ${posting.company}`}
            />
          }
          variant="outline"
          size="lg"
          className="self-start"
        >
          Apply
          <ExternalLink data-icon="inline-end" aria-hidden />
        </Button>
      </div>
    </li>
  );
}
