import { Panel } from '@/shared/ui';

const BLOCK = 'rounded-lg bg-surface-subtle';

function PanelPlaceholder({ title, rows }: { title: string; rows: number }) {
  return (
    <Panel title={title}>
      <div className="flex flex-col gap-4 p-5 sm:p-6" aria-hidden>
        {Array.from({ length: rows }, (_, index) => (
          <div key={index} className={`h-10 ${BLOCK}`} />
        ))}
      </div>
    </Panel>
  );
}

/** Placeholder shaped like the dashboard content, shown while the query loads. */
export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" role="status">
      <span className="sr-only">Loading your dashboard…</span>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4" aria-hidden>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="rounded-card border bg-card p-5 shadow-card">
            <div className={`h-4 w-24 ${BLOCK}`} />
            <div className={`mt-3 h-9 w-16 ${BLOCK}`} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_400px]">
        <PanelPlaceholder title="Top matches" rows={3} />
        <PanelPlaceholder title="AI companion" rows={3} />
      </div>
    </div>
  );
}
