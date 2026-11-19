import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type PanelProps = {
  title: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
};

export function Panel({ title, icon, action, className, children }: PanelProps) {
  return (
    <section className={cn('flex flex-col rounded-panel border bg-card shadow-card', className)}>
      <header className="flex min-h-16 items-center justify-between gap-4 border-b px-5 py-4 sm:px-6">
        <h2 className="flex items-center gap-2.5 text-lg/[26px] font-semibold text-balance">
          {icon}
          {title}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}
