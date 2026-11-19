export function MatchScore({ score }: { score: number }) {
  return (
    <p className="text-right">
      <span className="block text-lg/[26px] font-semibold text-primary tabular-nums">{score}%</span>
      <span className="block text-xs/4 font-semibold tracking-[0.06em] text-ink-secondary uppercase">
        match
      </span>
    </p>
  );
}
