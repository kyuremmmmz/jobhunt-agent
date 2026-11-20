'use client';

import Link from 'next/link';
import { PRIMARY_NAV } from '../config/navigation';
import { useActiveNav } from '../hooks/useActiveNav';

export function MobileTabBar() {
  const { isActive } = useActiveNav();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {PRIMARY_NAV.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isActive(href) ? 'page' : undefined}
          className="flex h-[68px] flex-col items-center justify-center gap-1 text-xs font-medium text-ink-secondary transition-colors duration-150 aria-[current=page]:text-primary"
        >
          <Icon className="size-5" aria-hidden />
          {label}
        </Link>
      ))}
    </nav>
  );
}
