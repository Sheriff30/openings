import { Briefcase, Send, type LucideIcon } from 'lucide-react';

/** A person's own pages. */
export const ACCOUNT_LINKS: { path: string; label: string; Icon: LucideIcon }[] = [
  { path: '/applications', label: 'account.applications', Icon: Send },
  { path: '/hire', label: 'account.hire', Icon: Briefcase },
];
