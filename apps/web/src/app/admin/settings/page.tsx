import type { Metadata } from 'next';
import { getMainStore, getSettings } from '@shop/core';
import PageContainer from '@/components/layout/page-container';
import { SettingsView } from '@/components/admin/settings/SettingsView';
import { requireAdminPage } from '@/lib/session';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Settings' };

export default async function AdminSettingsPage() {
  await requireAdminPage();
  const [settings, main] = await Promise.all([getSettings(), getMainStore()]);
  return (
    <PageContainer pageTitle='Settings' pageDescription='Platform settings and the main store contact.'>
      <SettingsView
        settings={settings}
        contact={{ contactTelegram: main.contactTelegram ?? '', contactPhone: main.contactPhone ?? '' }}
      />
    </PageContainer>
  );
}
