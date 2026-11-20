import { usePathname } from 'next/navigation';
import { PRIMARY_NAV, SECONDARY_NAV } from '../config/navigation';

const ALL_NAV = [...PRIMARY_NAV, ...SECONDARY_NAV];

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function useActiveNav() {
  const pathname = usePathname();
  return {
    isActive: (href: string) => isActivePath(pathname, href),
    current: ALL_NAV.find((item) => isActivePath(pathname, item.href)),
  };
}
