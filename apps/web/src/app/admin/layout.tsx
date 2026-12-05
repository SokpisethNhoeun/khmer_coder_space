import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { getSettings, getStaffUser } from '@shop/core';
import { StaffShell } from '@/components/layout/staff-shell';
import { requireAdminPage } from '@/lib/session';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s · Admin' },
  robots: { index: false, follow: false }
};

async function shopName(): Promise<string> {
  try {
    return (await getSettings()).shopName;
  } catch {
    return 'Admin';
  }
}

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { userId } = await requireAdminPage();
  const [user, title] = await Promise.all([getStaffUser(userId), shopName()]);

  return (
    <StaffShell
      area='admin'
      title={title}
      user={{ name: user?.name ?? 'Admin', email: user?.email ?? '' }}
    >
      {children}
    </StaffShell>
  );
}
