import type { LucideIcon } from 'lucide-react';

export type StaffArea = 'admin' | 'reseller';

export interface NavItem {
  title: string;
  url: string;
  icon?: LucideIcon;
  /** Active only on an exact path match (overview pages whose url is a prefix of every other page). */
  exact?: boolean;
  shortcut?: [string, string];
  description?: string;
  items?: NavItem[];
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}
