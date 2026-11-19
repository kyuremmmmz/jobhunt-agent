import { cn } from '@/lib/utils';

export type StatCaptionTone = 'positive' | 'info' | 'muted';

type StatCardProps = {
  label: string;
  value: number;
  caption?: string;
  captionTone?: StatCaptionTone;
};

const CAPTION_TONE: Record<StatCaptionTone, string> = {
  positive: 'text-success',
  info: 'text-primary',
  muted: 'text-muted-foreground',
};

/** Renders a dt/dd pair, so the parent must be a <dl>. */
export function StatCard({ label, value, caption, captionTone = 'muted' }: StatCardProps) {
  return (
    <div className="rounded-card border bg-card p-5 shadow-card">
      <dt className="text-sm font-medium text-ink-secondary">{label}</dt>
      <dd className="mt-3 flex items-baseline gap-2">
        <span className="text-[30px]/9 font-[650] tabular-nums">{value}</span>
        {caption && (
          <span className={cn('text-xs font-medium', CAPTION_TONE[captionTone])}>{caption}</span>
        )}
      </dd>
    </div>
  );
}
