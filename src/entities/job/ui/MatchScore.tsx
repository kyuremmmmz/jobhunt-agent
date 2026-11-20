export function MatchScore({ score }: { score: number }) {
  return (
    <p>
      <span className="block text-lg/[26px] font-semibold text-primary tabular-nums">{score}%</span>
      <span className="block type-overline">match</span>
    </p>
  );
}
