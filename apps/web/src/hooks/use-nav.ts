'use client';

import { usePathname } from 'next/navigation';
import { areaFromPath, navFor } from '@/config/nav-config';
import type { NavGroup, NavItem, StaffArea } from '@/types';

/** Nav groups for a staff area (falls back to the area of the current path). */
export function useStaffNav(area?: StaffArea): NavGroup[] {
  const pathname = usePathname();
  return navFor(area ?? areaFromPath(pathname));
}

export function isActiveNavPath(pathname: string, item: Pick<NavItem, 'url' | 'exact'>): boolean {
  if (item.exact) return pathname === item.url;
  return pathname === item.url || pathname.startsWith(`${item.url}/`);
}
