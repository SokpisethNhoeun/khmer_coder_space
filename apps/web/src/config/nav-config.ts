import {
  Banknote,
  Bot,
  Gamepad2,
  Headset,
  Images,
  LayoutDashboard,
  Palette,
  ReceiptText,
  ScrollText,
  Settings,
  Store,
  Tags,
  Wallet
} from 'lucide-react';
import type { NavGroup, StaffArea } from '@/types';

/** Admin panel (§4.7) — main host, ADMIN only. */
export const adminNav: NavGroup[] = [
  {
    label: 'Shop',
    items: [
      { title: 'Overview', url: '/admin', icon: LayoutDashboard, exact: true, shortcut: ['g', 'o'] },
      { title: 'Catalog', url: '/admin/catalog', icon: Gamepad2, shortcut: ['g', 'c'] },
      { title: 'Banners', url: '/admin/banners', icon: Images, shortcut: ['g', 'b'] },
      { title: 'Orders', url: '/admin/orders', icon: ReceiptText, shortcut: ['g', 'r'] }
    ]
  },
  {
    label: 'Resellers',
    items: [
      { title: 'Resellers', url: '/admin/resellers', icon: Store, shortcut: ['g', 's'] },
      { title: 'Withdrawals', url: '/admin/withdrawals', icon: Banknote, shortcut: ['g', 'w'] }
    ]
  },
  {
    label: 'System',
    items: [
      { title: 'Settings', url: '/admin/settings', icon: Settings },
      { title: 'AI logs', url: '/admin/ai-logs', icon: ScrollText },
      { title: 'AI assistant', url: '/admin/assistant', icon: Bot, shortcut: ['g', 'a'] }
    ]
  }
];

/** Reseller dashboard (§4.6) — main host, RESELLER only. */
export const resellerNav: NavGroup[] = [
  {
    label: 'My store',
    items: [
      { title: 'Overview', url: '/dashboard', icon: LayoutDashboard, exact: true, shortcut: ['g', 'o'] },
      { title: 'Branding', url: '/dashboard/branding', icon: Palette },
      { title: 'Banners', url: '/dashboard/banners', icon: Images, shortcut: ['g', 'b'] },
      { title: 'Contact', url: '/dashboard/contact', icon: Headset },
      { title: 'Prices', url: '/dashboard/prices', icon: Tags, shortcut: ['g', 'p'] }
    ]
  },
  {
    label: 'Sales',
    items: [
      { title: 'Orders', url: '/dashboard/orders', icon: ReceiptText, shortcut: ['g', 'r'] },
      { title: 'Wallet', url: '/dashboard/wallet', icon: Wallet, shortcut: ['g', 'w'] }
    ]
  },
  {
    label: 'More',
    items: [
      { title: 'Settings', url: '/dashboard/settings', icon: Settings },
      { title: 'AI assistant', url: '/dashboard/assistant', icon: Bot, shortcut: ['g', 'a'] }
    ]
  }
];

export function navFor(area: StaffArea): NavGroup[] {
  return area === 'admin' ? adminNav : resellerNav;
}

/** Area from a pathname (used when a shell part is rendered without an explicit area). */
export function areaFromPath(pathname: string): StaffArea {
  return pathname === '/dashboard' || pathname.startsWith('/dashboard/') ? 'reseller' : 'admin';
}
