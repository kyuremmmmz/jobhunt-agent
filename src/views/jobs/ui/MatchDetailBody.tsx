import {
  ConfidenceBadge,
  EligibilityBadge,
  MatchCriteriaList,
  SkillChips,
  type JobMatchDetail,
} from '@/entities/job';

export function MatchDetailBody({ job }: { job: JobMatchDetail }) {
  return (
    <>
      <div className="flex gap-4">
        <p className="grid size-24 shrink-0 place-content-center rounded-card border border-primary/15 bg-accent text-center">
          <span className="text-[30px]/9 font-[650] text-primary tabular-nums">{job.matchScore}%</span>
          <span className="type-overline text-accent-foreground">match</span>
        </p>
        <div className="flex min-w-0 flex-col gap-2.5">
          <div className="flex flex-wrap gap-2">
            <EligibilityBadge eligibility={job.eligibility} />
            <ConfidenceBadge confidence={job.confidence} />
          </div>
          <p className="text-sm/[22px] font-medium">{job.summary}</p>
        </div>
      </div>
      <p className="max-w-[70ch] text-sm/[22px] text-ink-secondary">{job.reasoning}</p>
      <section className="flex flex-col gap-4">
        <h3 className="text-[15px]/[22px] font-semibold">Match criteria</h3>
        <MatchCriteriaList criteria={job.criteria} />
      </section>
      <section className="flex flex-col gap-4">
        <SkillChips label="Matched skills" skills={job.matchedSkills} tone="matched" />
        <SkillChips label="Missing required skills" skills={job.missingRequiredSkills} tone="missing" />
        <SkillChips label="Missing preferred skills" skills={job.missingPreferredSkills} tone="missing" />
      </section>
    </>
  );
}
