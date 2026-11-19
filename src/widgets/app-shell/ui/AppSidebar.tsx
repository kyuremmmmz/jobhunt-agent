'use client';

import Link from 'next/link';
import { PRIMARY_NAV, useActiveNav } from '../model/navigation';
import { Wordmark } from './Wordmark';

export function AppSidebar() {
  const { isActive } = useActiveNav();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[232px] flex-col border-r bg-sidebar lg:flex">
      <div className="flex h-[72px] items-center border-b px-6">
        <Wordmark />
      </div>
      <nav aria-label="Main" className="flex flex-col gap-1 p-4">
        {PRIMARY_NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? 'page' : undefined}
            className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-sidebar-foreground transition-colors duration-150 hover:bg-surface-subtle aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium aria-[current=page]:text-sidebar-accent-foreground"
          >
            <Icon className="size-[18px]" aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
