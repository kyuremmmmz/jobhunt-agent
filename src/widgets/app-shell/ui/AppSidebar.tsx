'use client';

import Link from 'next/link';
import { PRIMARY_NAV, SECONDARY_NAV, type NavItem } from '../config/navigation';
import { useActiveNav } from '../hooks/useActiveNav';
import { Wordmark } from './Wordmark';

function SidebarLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm text-sidebar-foreground transition-colors duration-150 hover:bg-surface-subtle aria-[current=page]:bg-sidebar-accent aria-[current=page]:font-medium aria-[current=page]:text-sidebar-accent-foreground"
    >
      <Icon className="size-[18px]" aria-hidden />
      {item.label}
    </Link>
  );
}

export function AppSidebar() {
  const { isActive } = useActiveNav();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[232px] flex-col border-r bg-sidebar lg:flex">
      <div className="flex h-[72px] items-center border-b px-6">
        <Wordmark />
      </div>
      <nav aria-label="Main" className="flex flex-col gap-1 p-4">
        {PRIMARY_NAV.map((item) => (
          <SidebarLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
      </nav>
      <nav aria-label="Account" className="mt-auto flex flex-col gap-1 border-t p-4">
        {SECONDARY_NAV.map((item) => (
          <SidebarLink key={item.href} item={item} active={isActive(item.href)} />
        ))}
      </nav>
    </aside>
  );
}
