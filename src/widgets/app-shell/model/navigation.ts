import { usePathname } from 'next/navigation';
import { Briefcase, FileText, LayoutGrid, MessageSquare, type LucideIcon } from 'lucide-react';

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const PRIMARY_NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutGrid },
  { href: '/jobs', label: 'Jobs', icon: Briefcase },
  { href: '/applications', label: 'Applications', icon: FileText },
  { href: '/chat', label: 'AI assistant', icon: MessageSquare },
];

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function useActiveNav() {
  const pathname = usePathname();
  return {
    isActive: (href: string) => isActivePath(pathname, href),
    current: PRIMARY_NAV.find((item) => isActivePath(pathname, item.href)),
  };
}
