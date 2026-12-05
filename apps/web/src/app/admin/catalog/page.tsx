import { adminListGames } from '@shop/core';
import PageContainer from '@/components/layout/page-container';
import { GamesTable } from '@/components/admin/catalog/GamesTable';
import { requireAdminPage } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function AdminCatalogPage() {
  await requireAdminPage();
  const games = await adminListGames();
  return (
    <PageContainer pageTitle='Catalog' pageDescription='Games and their packages. Deactivate instead of deleting.'>
      <GamesTable games={games} />
    </PageContainer>
  );
}
