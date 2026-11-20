import {
  Briefcase,
  CircleHelp,
  FileText,
  LayoutGrid,
  MessageSquare,
  Settings,
  type LucideIcon,
} from 'lucide-react';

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

// Pinned to the sidebar bottom on desktop; reached from the account menu on phones.
export const SECONDARY_NAV: NavItem[] = [
  { href: '/settings', label: 'Settings', icon: Settings },
  { href: '/support', label: 'Support', icon: CircleHelp },
];
