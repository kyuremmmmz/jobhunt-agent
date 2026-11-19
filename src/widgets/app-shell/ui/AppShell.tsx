import type { ReactNode } from 'react';
import { AppSidebar } from './AppSidebar';
import { AppTopBar } from './AppTopBar';
import { MobileTabBar } from './MobileTabBar';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col lg:pl-[232px]">
      <AppSidebar />
      <AppTopBar />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 pb-[88px] sm:px-8 sm:pt-8 lg:pb-8">
        {children}
      </main>
      <MobileTabBar />
    </div>
  );
}
