import PageContainer from '@/components/layout/page-container';
import { BannerManager } from '@/components/admin/BannerManager';
import { requireAdminPage } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function AdminBannersPage() {
  await requireAdminPage();
  return (
    <PageContainer pageTitle='Banners' pageDescription='Main store slider'>
      <BannerManager endpoint='/api/admin/banners' />
    </PageContainer>
  );
}
