'use client';

import { Bell, ChevronRight, Search, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useActiveNav } from '../model/navigation';
import { Wordmark } from './Wordmark';

export function AppTopBar() {
  const { current } = useActiveNav();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b bg-card px-4 sm:px-8 lg:h-[72px]">
      <div className="lg:hidden">
        <Wordmark />
      </div>
      <nav aria-label="Breadcrumb" className="hidden lg:block">
        <ol className="flex items-center gap-2 text-sm text-muted-foreground">
          <li className="flex items-center gap-2">
            Workspace
            <ChevronRight className="size-3.5" aria-hidden />
          </li>
          <li aria-current="page" className="font-medium text-foreground">
            {current?.label}
          </li>
        </ol>
      </nav>
      <div className="flex items-center gap-2 sm:gap-4">
        <form action="/jobs" role="search" className="relative hidden sm:block">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input name="q" type="search" placeholder="Search jobs…" aria-label="Search jobs" className="h-10 w-64 bg-card pl-9" />
        </form>
        <Button variant="ghost" size="icon-lg" aria-label="Notifications">
          <Bell className="size-5" aria-hidden />
        </Button>
        <span className="hidden size-8 place-items-center rounded-full bg-accent text-accent-foreground sm:grid" aria-label="Account" role="img">
          <UserRound className="size-4" aria-hidden />
        </span>
      </div>
    </header>
  );
}
