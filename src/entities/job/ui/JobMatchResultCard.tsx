import type { JobMatchResult } from '../model/types';
import { ConfidenceBadge } from './ConfidenceBadge';
import { EligibilityBadge } from './EligibilityBadge';
import { MatchCriteriaList } from './MatchCriteriaList';
import { SkillChips } from './SkillChips';

/** Compact breakdown of one matchJob result; the assistant's text explains it in words. */
export function JobMatchResultCard({ result }: { result: JobMatchResult }) {
  const clarifications = result.applicationReadiness.clarificationsNeeded;
  return (
    <section aria-label="Job match result" className="flex flex-col gap-5 rounded-card border bg-card p-4 sm:p-5">
      <div className="flex items-center gap-4">
        <p className="grid size-16 shrink-0 place-content-center rounded-card border border-primary/15 bg-accent text-center">
          <span className="text-xl/7 font-[650] text-primary tabular-nums">{result.matchScore}%</span>
          <span className="type-overline text-accent-foreground">match</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <EligibilityBadge eligibility={result.eligibility} />
          <ConfidenceBadge confidence={result.confidence} />
        </div>
      </div>
      <MatchCriteriaList criteria={result.criteria} />
      <SkillChips label="Matched skills" skills={result.matchedSkills} tone="matched" />
      <SkillChips label="Missing required skills" skills={result.missingRequiredSkills} tone="missing" />
      <SkillChips label="Missing preferred skills" skills={result.missingPreferredSkills} tone="missing" />
      {clarifications.length > 0 && (
        <div>
          <h4 className="mb-2 type-overline">Clarify before applying</h4>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm/[22px] text-ink-secondary">
            {clarifications.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
